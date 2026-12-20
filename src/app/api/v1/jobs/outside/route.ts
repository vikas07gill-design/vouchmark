import { publicOutsideJobs } from "@/server/outsideJobs";
import { ok } from "@/server/v1";

export const dynamic = "force-dynamic";

/** Jobs from other sites (Adzuna / Jooble). Open one with GET /api/outside-jobs/go/{id} in the browser. */
export async function GET() {
  return ok({ jobs: await publicOutsideJobs() });
}
