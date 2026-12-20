import { currentSession, fail, json } from "@/server/api";
import { allGovtJobs, publicGovtJobs, removeGovtJob, saveGovtJob } from "@/server/govtJobs";
import { govtFeedCache, govtFeedSetting, readNotice, refreshGovtFeeds } from "@/server/govtFeeds";
import type { GovtJob } from "@/lib/govtJobs";
import type { GovtFeedSetting } from "@/lib/govtFeeds";
import { setRecord } from "@/server/storage";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

async function ownerView() {
  const [jobs, feeds, cache] = await Promise.all([allGovtJobs(), govtFeedSetting(), govtFeedCache()]);
  return { jobs, feeds, feedStatus: { fetchedAt: cache.fetchedAt, errors: cache.errors, added: cache.added } };
}

/** Everyone (even without login): checked notices, open or closed in the last 30 days. Owner: every notice + the feed setting. */
export async function GET() {
  const s = await currentSession();
  if (s?.role === "owner") return json({ ok: true, ...(await ownerView()) });
  void refreshGovtFeeds().catch(() => {}); // checks the feeds in the background when the last check is old
  return json({ ok: true, jobs: await publicGovtJobs() });
}

const txt = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/**
 * Owner only:
 * { job, id? } add / change a notice (saving one that waits for review publishes it) · { remove: id }
 * { read: url } fill the form from an official link or PDF · { feeds } save the auto-find setting · { refreshFeeds: true }
 */
export async function POST(req: Request) {
  const s = await currentSession();
  if (s?.role !== "owner") return fail("Owner only.", 403);
  const b = (await req.json().catch(() => ({}))) as { job?: Partial<GovtJob>; id?: string; remove?: string; read?: string; feeds?: Partial<GovtFeedSetting>; refreshFeeds?: boolean };
  if (typeof b.remove === "string") {
    await removeGovtJob(b.remove);
    return json({ ok: true, ...(await ownerView()) });
  }
  if (typeof b.read === "string") {
    const url = txt(b.read, 1000);
    if (!url) return fail("Paste the official notification link.");
    const r = await readNotice(/^https?:\/\//i.test(url) ? url : `https://${url}`);
    if ("error" in r) return fail(`${r.error} You can still fill the form by hand.`);
    return json({ ok: true, draft: r.draft, found: Object.keys(r.draft).length });
  }
  if (b.feeds) {
    const n = b.feeds;
    const feeds = [...new Set((Array.isArray(n.feeds) ? n.feeds : []).map((f) => txt(f, 1000)).filter((f) => /^https?:\/\/\S+\.\S+/i.test(f)))].slice(0, 10);
    const words = (Array.isArray(n.words) ? n.words : []).map((w) => txt(w, 40).toLowerCase()).filter(Boolean).slice(0, 20);
    const next: GovtFeedSetting = { on: n.on === true, feeds, words, autoPublish: n.autoPublish === true };
    if (next.on && !feeds.length) return fail("Add at least one feed link (it starts with https://).");
    await setRecord("setting", "govt_feeds", next);
    if (next.on) await refreshGovtFeeds(true);
    return json({ ok: true, ...(await ownerView()) });
  }
  if (b.refreshFeeds) {
    if (!(await govtFeedSetting()).on) return fail("Switch auto-find on first.");
    await refreshGovtFeeds(true);
    return json({ ok: true, ...(await ownerView()) });
  }
  if (!b.job || typeof b.job !== "object") return fail("Bad request.");
  const r = await saveGovtJob(b.job, typeof b.id === "string" && b.id ? b.id : undefined);
  if ("error" in r) return fail(r.error);
  return json({ ok: true, job: r.job, ...(await ownerView()) });
}
