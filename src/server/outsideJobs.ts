import { DEFAULT_OUTSIDE, dedupe, fromAdzuna, fromJooble, type OutsideCache, type OutsideJob, type OutsideSetting } from "@/lib/outsideJobs";
import { isFinanceTitle } from "@/lib/focus";
import { todayIST } from "@/lib/govtJobs";
import { pickedJobs } from "@/lib/pickedJobs";
import { getRecord, setRecord, withLock } from "./storage";

const FRESH_MS = 6 * 3600 * 1000; // fetch again after 6 hours (Jooble's free key allows 100 calls a day)
const MAX_JOBS = 300;
const TIMEOUT_MS = 12000;

export async function outsideSetting(): Promise<OutsideSetting> {
  const v = await getRecord<Partial<OutsideSetting>>("setting", "outside_jobs");
  return {
    ...DEFAULT_OUTSIDE, ...v,
    // Keys may also come from Hostinger environment variables.
    adzunaId: v?.adzunaId || process.env.ADZUNA_APP_ID || "",
    adzunaKey: v?.adzunaKey || process.env.ADZUNA_APP_KEY || "",
    joobleKey: v?.joobleKey || process.env.JOOBLE_KEY || "",
  };
}

export async function outsideCache(): Promise<OutsideCache> {
  return (await getRecord<OutsideCache>("cache", "outside_jobs")) ?? { fetchedAt: "", jobs: [], errors: [] };
}

type Fetcher = typeof fetch;

async function getJson(f: Fetcher, url: string, init?: RequestInit) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  try {
    const r = await f(url, { ...init, signal: ctl.signal, headers: { accept: "application/json", ...(init?.headers ?? {}) } });
    if (!r.ok) throw new Error(r.status === 401 || r.status === 403 ? "key not accepted" : r.status === 429 ? "daily limit reached" : `error ${r.status}`);
    return (await r.json()) as Record<string, unknown>;
  } finally {
    clearTimeout(t);
  }
}

/** Ask both sites for every search line. Returns jobs plus a plain-words error per failed call. */
export async function fetchOutside(s: OutsideSetting, f: Fetcher = fetch): Promise<{ jobs: OutsideJob[]; errors: string[] }> {
  const jobs: OutsideJob[] = [];
  const errors: string[] = [];
  const searches = s.searches.map((q) => q.trim()).filter(Boolean).slice(0, 8);
  for (const q of searches) {
    if (s.adzunaId && s.adzunaKey) {
      const p = new URLSearchParams({ app_id: s.adzunaId, app_key: s.adzunaKey, what: q, results_per_page: "30", max_days_old: "30", sort_by: "date" });
      if (s.location && !/^india$/i.test(s.location)) p.set("where", s.location);
      try {
        const d = await getJson(f, `https://api.adzuna.com/v1/api/jobs/in/search/1?${p}`);
        for (const r of Array.isArray(d.results) ? d.results : []) { const j = fromAdzuna(r as Record<string, unknown>); if (j) jobs.push(j); }
      } catch (e) {
        errors.push(`Adzuna "${q}": ${e instanceof Error && e.name !== "AbortError" && e.name !== "TypeError" ? e.message : "could not reach the site"}`);
      }
    }
    if (s.joobleKey) {
      try {
        const d = await getJson(f, `https://jooble.org/api/${encodeURIComponent(s.joobleKey)}`, {
          method: "POST", headers: { "content-type": "application/json" },
          body: JSON.stringify({ keywords: q, location: s.location || "India", page: 1, ResultOnPage: 30 }),
        });
        for (const r of Array.isArray(d.jobs) ? d.jobs : []) { const j = fromJooble(r as Record<string, unknown>); if (j) jobs.push(j); }
      } catch (e) {
        errors.push(`Jooble "${q}": ${e instanceof Error && e.name !== "AbortError" && e.name !== "TypeError" ? e.message : "could not reach the site"}`);
      }
    }
  }
  const sorted = dedupe(jobs).sort((a, b) => (b.postedAt || "").localeCompare(a.postedAt || ""));
  return { jobs: sorted.slice(0, MAX_JOBS), errors };
}

let running: Promise<OutsideCache> | undefined;

/** Fetch again now (owner's button) or when the saved list is older than 6 hours. */
export async function refreshOutside(force = false): Promise<OutsideCache> {
  const s = await outsideSetting();
  const cache = await outsideCache();
  const hasKey = (s.adzunaId && s.adzunaKey) || s.joobleKey;
  if (!s.on || !hasKey) return cache;
  if (!force && cache.fetchedAt && Date.now() - Date.parse(cache.fetchedAt) < FRESH_MS) return cache;
  running ??= (async () => {
    try {
      const { jobs, errors } = await fetchOutside(s);
      // If every call failed, keep the old list rather than emptying the Jobs page.
      const next: OutsideCache = { fetchedAt: new Date().toISOString(), jobs: jobs.length || !cache.jobs.length ? jobs : cache.jobs, errors };
      await setRecord("cache", "outside_jobs", next);
      return next;
    } finally {
      running = undefined;
    }
  })();
  return running;
}

/** Hand-picked jobs from company websites, shown even when Adzuna / Jooble are off, minus the ones the owner removed. */
export async function openPickedJobs(): Promise<OutsideJob[]> {
  const hidden = new Set((await outsideSetting()).hidden);
  return pickedJobs(todayIST()).filter((j) => !hidden.has(j.id));
}

/** What job seekers see: picked jobs, then Adzuna / Jooble when switched on. Not hidden by the owner, links kept on the server. */
export async function publicOutsideJobs(): Promise<Omit<OutsideJob, "url">[]> {
  const s = await outsideSetting();
  const picked = await openPickedJobs();
  const hidden = new Set(s.hidden);
  const feed = s.on ? (await refreshOutside()).jobs.filter((j) => !hidden.has(j.id) && isFinanceTitle(j.title)) : [];
  return [...picked, ...feed].map((j) => ({ id: j.id, source: j.source, title: j.title, company: j.company, city: j.city, salary: j.salary, snippet: j.snippet, postedAt: j.postedAt }));
}

/** Apply clicks: a running total plus one counter per day (last 30 days kept). */
export async function countOutsideClick() {
  await withLock(async () => {
    const c = (await getRecord<Record<string, number>>("setting", "outside_clicks")) ?? {};
    const day = new Date().toISOString().slice(0, 10);
    const keep = Object.fromEntries(Object.entries(c).filter(([k]) => /^\d{4}-/.test(k)).sort().slice(-29));
    await setRecord("setting", "outside_clicks", { ...keep, total: (c.total ?? 0) + 1, [day]: (c[day] ?? 0) + 1 });
  });
}
