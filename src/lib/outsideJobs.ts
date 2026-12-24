// Jobs from outside job sites (Adzuna, Jooble). We only show a short card; Apply always opens
// the job on the source site. Nothing here is scraped: both sites give these jobs through
// their official free APIs, which allow showing them with a link back.

/** "company" = picked by hand from the company's own career page (pickedJobs.ts). */
export type OutsideSource = "adzuna" | "jooble" | "company";

export type OutsideJob = {
  /** Our id: "<source>-<their id>". */
  id: string;
  source: OutsideSource;
  title: string;
  company: string;
  city: string;
  /** Salary as text, e.g. "₹30,000 – ₹45,000 / month", or "" when the job has none. */
  salary: string;
  snippet: string;
  /** YYYY-MM-DD, or "" when unknown. */
  postedAt: string;
  /** Link on the source site. Only the server and the owner see it; job seekers go through /api/outside-jobs/go/<id>. */
  url: string;
};

export type OutsideSetting = {
  on: boolean;
  adzunaId: string;
  adzunaKey: string;
  joobleKey: string;
  /** What to search, one per line, e.g. "sales executive", "software developer", "accountant". */
  searches: string[];
  /** Where, e.g. "India", "Delhi". Empty = all India. */
  location: string;
  /** Jobs the owner removed. */
  hidden: string[];
};

export const DEFAULT_OUTSIDE: OutsideSetting = {
  on: false, adzunaId: "", adzunaKey: "", joobleKey: "",
  searches: ["sales executive", "customer support", "software developer", "accountant", "hr executive", "data entry"],
  location: "", hidden: [],
};

export type OutsideCache = { fetchedAt: string; jobs: OutsideJob[]; errors: string[] };

export const SOURCE_NAME: Record<OutsideSource, string> = { adzuna: "Adzuna", jooble: "Jooble", company: "company website" };

const clean = (v: unknown, max: number) =>
  typeof v === "string" ? v.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim().slice(0, max) : "";

const isoDay = (v: unknown) => {
  if (typeof v !== "string") return "";
  const t = Date.parse(v);
  return Number.isFinite(t) ? new Date(t).toISOString().slice(0, 10) : "";
};

const httpsUrl = (v: unknown) => (typeof v === "string" && /^https?:\/\/[^\s]+$/i.test(v) ? v.replace(/^http:/i, "https:") : "");

const inrNum = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

/** Adzuna gives yearly salary numbers. Shown per month, like the rest of the portal. */
export function adzunaSalary(min?: unknown, max?: unknown) {
  const lo = Number(min), hi = Number(max);
  const m = (n: number) => inrNum(n / 12);
  if (lo > 0 && hi > 0 && hi !== lo) return `${m(lo)} – ${m(hi)} / month`;
  if (lo > 0 || hi > 0) return `${m(lo > 0 ? lo : hi)} / month`;
  return "";
}

/** One job from Adzuna's /jobs/in/search response. */
export function fromAdzuna(r: Record<string, unknown>): OutsideJob | undefined {
  const id = r.id != null ? String(r.id).slice(0, 40) : "";
  const url = httpsUrl(r.redirect_url);
  const title = clean(r.title, 120);
  if (!id || !url || !title) return undefined;
  const co = (r.company ?? {}) as { display_name?: unknown };
  const loc = (r.location ?? {}) as { display_name?: unknown };
  return {
    id: `adzuna-${id}`, source: "adzuna", title, company: clean(co.display_name, 100), city: clean(loc.display_name, 80),
    salary: adzunaSalary(r.salary_min, r.salary_max), snippet: clean(r.description, 300), postedAt: isoDay(r.created), url,
  };
}

/** One job from Jooble's POST /api/<key> response. */
export function fromJooble(r: Record<string, unknown>): OutsideJob | undefined {
  const id = r.id != null ? String(r.id).slice(0, 40) : "";
  const url = httpsUrl(r.link);
  const title = clean(r.title, 120);
  if (!id || !url || !title) return undefined;
  return {
    id: `jooble-${id}`, source: "jooble", title, company: clean(r.company, 100), city: clean(r.location, 80),
    salary: clean(r.salary, 60), snippet: clean(r.snippet, 300), postedAt: isoDay(r.updated), url,
  };
}

/** Same job listed twice (two searches, or both sites): keep the first. */
export function dedupe(jobs: OutsideJob[]) {
  const seen = new Set<string>();
  return jobs.filter((j) => {
    const k = `${j.title}|${j.company}|${j.city}`.toLowerCase().replace(/[^a-z0-9|]/g, "");
    if (seen.has(j.id) || seen.has(k)) return false;
    seen.add(j.id); seen.add(k);
    return true;
  });
}
