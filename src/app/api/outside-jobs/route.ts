import { currentSession, fail, json } from "@/server/api";
import { getRecord, setRecord } from "@/server/storage";
import { outsideCache, outsideSetting, publicOutsideJobs, refreshOutside } from "@/server/outsideJobs";
import { todayIST } from "@/lib/govtJobs";
import type { OutsideSetting } from "@/lib/outsideJobs";
import { pickedJobs } from "@/lib/pickedJobs";

export const dynamic = "force-dynamic";

/** Job seekers: the outside jobs (no links). Owner: the setting, the full list with links and errors, and click counts. */
export async function GET() {
  const s = await currentSession();
  if (s?.role === "owner") return json({ ok: true, ...(await ownerView()) });
  return json({ ok: true, jobs: await publicOutsideJobs() });
}

async function ownerView() {
  const [setting, cache, clicks] = await Promise.all([outsideSetting(), outsideCache(), getRecord<Record<string, number>>("setting", "outside_clicks")]);
  return { setting, cache: { ...cache, jobs: [...pickedJobs(todayIST()), ...cache.jobs] }, clicks: clicks ?? {} };
}

const txt = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Owner: save the setting, fetch now, or hide / show one job. */
export async function POST(req: Request) {
  const s = await currentSession();
  if (s?.role !== "owner") return fail("Owner only.", 403);
  const b = (await req.json().catch(() => ({}))) as { setting?: Partial<OutsideSetting>; refresh?: boolean; hide?: string; unhide?: string };
  const cur = await outsideSetting();
  if (b.setting) {
    const n = b.setting;
    const searches = (Array.isArray(n.searches) ? n.searches : []).map((q) => txt(q, 60)).filter(Boolean).slice(0, 8);
    const next: OutsideSetting = {
      on: n.on === true,
      adzunaId: txt(n.adzunaId, 80), adzunaKey: txt(n.adzunaKey, 120), joobleKey: txt(n.joobleKey, 120),
      searches, location: txt(n.location, 60), hidden: cur.hidden,
    };
    if (next.on && !((next.adzunaId && next.adzunaKey) || next.joobleKey)) return fail("Add an Adzuna App ID and key, or a Jooble key, before switching outside jobs on.");
    if (next.on && !searches.length) return fail("Add at least one search, like sales executive.");
    await setRecord("setting", "outside_jobs", next);
    if (next.on) await refreshOutside(true);
    return json({ ok: true, ...(await ownerView()) });
  }
  if (b.refresh) {
    if (!cur.on) return fail("Switch outside jobs on first.");
    await refreshOutside(true);
    return json({ ok: true, ...(await ownerView()) });
  }
  const id = txt(b.hide ?? b.unhide, 60);
  if (!id) return fail("Bad request.");
  const hidden = b.hide ? [...new Set([...cur.hidden, id])].slice(-2000) : cur.hidden.filter((x) => x !== id);
  const saved = (await getRecord<Partial<OutsideSetting>>("setting", "outside_jobs")) ?? {};
  await setRecord("setting", "outside_jobs", { ...saved, hidden });
  return json({ ok: true, ...(await ownerView()) });
}
