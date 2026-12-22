import type { Metadata } from "next";
import { GuestJobs } from "@/components/GuestJobs";
import { JobsBrowser } from "@/components/JobsBrowser";
import { BRAND } from "@/lib/config";
import { AREA } from "@/lib/focus";
import { currentSession } from "@/server/auth";
import { publicJobs } from "@/server/publicJobs";

export const metadata: Metadata = {
  title: `Accountant and finance jobs in ${AREA} · ${BRAND}`,
  description: `Accountant, GST, TDS, audit and finance jobs in Delhi, Gurugram, Noida, Ghaziabad and Faridabad. Free to apply.`,
};

export default async function JobsPage({ searchParams }: { searchParams: Promise<{ q?: string | string[]; city?: string | string[] }> }) {
  const p = await searchParams;
  const one = (v?: string | string[]) => (typeof v === "string" ? v.trim().slice(0, 60) : "");
  if ((await currentSession())?.role) return <JobsBrowser />;
  return <GuestJobs jobs={await publicJobs().catch(() => [])} q={one(p.q)} city={one(p.city)} />;
}
