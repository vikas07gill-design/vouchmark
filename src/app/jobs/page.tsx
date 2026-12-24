import type { Metadata } from "next";
import { GuestJobs } from "@/components/GuestJobs";
import { JobsBrowser } from "@/components/JobsBrowser";
import { BRAND } from "@/lib/config";
import { isJobKind } from "@/lib/jobKind";
import { AREA } from "@/lib/focus";
import { currentSession } from "@/server/auth";
import { openPickedJobs } from "@/server/outsideJobs";
import { publicJobs } from "@/server/publicJobs";

export const metadata: Metadata = {
  title: `Accountant and finance jobs in ${AREA} · ${BRAND}`,
  description: `Accountant, GST, TDS, audit and finance jobs in Delhi, Gurugram, Noida, Ghaziabad and Faridabad. Free to apply.`,
};

export default async function JobsPage({ searchParams }: { searchParams: Promise<{ q?: string | string[]; city?: string | string[]; kind?: string | string[] }> }) {
  const p = await searchParams;
  const one = (v?: string | string[]) => (typeof v === "string" ? v.trim().slice(0, 60) : "");
  const kind = one(p.kind);
  if ((await currentSession())?.role) return <JobsBrowser />;
  const [jobs, picked] = await Promise.all([publicJobs().catch(() => []), openPickedJobs().catch(() => [])]);
  // The link stays on the server; Apply goes through /api/outside-jobs/go/<id>.
  const outside = picked.map((j) => ({ ...j, url: undefined }));
  return <GuestJobs jobs={jobs} outside={outside} q={one(p.q)} city={one(p.city)} kind={isJobKind(kind) ? kind : undefined} />;
}
