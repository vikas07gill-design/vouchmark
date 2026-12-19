import type { Metadata } from "next";
import { BRAND } from "@/lib/config";
import { PageHeader } from "@/components/PageHeader";
import { GovtJobsList } from "@/components/GovtJobs";
import { publicGovtJobs } from "@/server/govtJobs";
import { refreshGovtFeeds } from "@/server/govtFeeds";

export const metadata: Metadata = {
  title: `Government Jobs (Sarkari Naukri) · Last dates, posts, eligibility · ${BRAND}`,
  description: "Latest government job notices: Banking, SSC, Railway, PSU, UPSC, State PSC, Defence, Teaching and more with last dates, eligibility and official apply links.",
};

export default async function GovtJobsPage() {
  void refreshGovtFeeds().catch(() => {}); // checks the feeds in the background when the last check is old
  const jobs = await publicGovtJobs().catch(() => []);
  return (
    <div>
      <PageHeader eyebrow="Sarkari Naukri" title="Government jobs" sub="Latest government job notices with posts, eligibility and last dates. Apply opens the official website. Always read the official notification before applying." />
      <GovtJobsList jobs={jobs} />
    </div>
  );
}
