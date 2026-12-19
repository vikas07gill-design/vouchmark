import type { Metadata } from "next";
import { BRAND } from "@/lib/config";
import { PageHeader } from "@/components/PageHeader";
import { GovtJobsList } from "@/components/GovtJobs";
import { publicGovtJobs } from "@/server/govtJobs";

export const metadata: Metadata = {
  title: `Government Jobs (Sarkari Naukri) · Last dates, posts, eligibility · ${BRAND}`,
  description: "Latest government job notices for accountants and graduates: Banking, SSC, Railway, PSU, State PSC and Audit & Accounts posts with last dates, eligibility and official apply links.",
};

export default async function GovtJobsPage() {
  const jobs = await publicGovtJobs().catch(() => []);
  return (
    <div>
      <PageHeader eyebrow="Sarkari Naukri" title="Government jobs" sub="Latest government job notices with posts, eligibility and last dates. Apply opens the official website. Always read the official notification before applying." />
      <GovtJobsList jobs={jobs} />
    </div>
  );
}
