import { publicGovtJobs } from "@/server/govtJobs";
import { refreshGovtFeeds } from "@/server/govtFeeds";
import { ok } from "@/server/v1";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Government job notices (Sarkari Naukri), open or closed in the last 30 days. No login needed. */
export async function GET() {
  void refreshGovtFeeds().catch(() => {});
  return ok({ jobs: await publicGovtJobs() });
}
