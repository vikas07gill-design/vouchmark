import { currentSession, fail, json } from "@/server/api";
import { allGovtJobs, publicGovtJobs, removeGovtJob, saveGovtJob } from "@/server/govtJobs";
import type { GovtJob } from "@/lib/govtJobs";

export const dynamic = "force-dynamic";

/** Everyone (even without login): open notices + ones closed in the last 30 days. Owner: every notice. */
export async function GET() {
  const s = await currentSession();
  return json({ ok: true, jobs: s?.role === "owner" ? await allGovtJobs() : await publicGovtJobs() });
}

/** Owner: add / change a notice ({ job, id? }) or remove one ({ remove: id }). */
export async function POST(req: Request) {
  const s = await currentSession();
  if (s?.role !== "owner") return fail("Owner only.", 403);
  const b = (await req.json().catch(() => ({}))) as { job?: Partial<GovtJob>; id?: string; remove?: string };
  if (typeof b.remove === "string") {
    await removeGovtJob(b.remove);
    return json({ ok: true, jobs: await allGovtJobs() });
  }
  if (!b.job || typeof b.job !== "object") return fail("Bad request.");
  const r = await saveGovtJob(b.job, typeof b.id === "string" && b.id ? b.id : undefined);
  if ("error" in r) return fail(r.error);
  return json({ ok: true, job: r.job, jobs: await allGovtJobs() });
}
