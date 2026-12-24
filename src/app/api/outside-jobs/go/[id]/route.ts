import { NextResponse } from "next/server";
import { countOutsideClick, openPickedJobs, outsideCache, outsideSetting } from "@/server/outsideJobs";

export const dynamic = "force-dynamic";

/** Apply on an outside job: count the click, then open the job on the source site. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [s, cache, picked] = await Promise.all([outsideSetting(), outsideCache(), openPickedJobs()]);
  const job = picked.find((j) => j.id === id) ?? (s.on && !s.hidden.includes(id) ? cache.jobs.find((j) => j.id === id) : undefined);
  // Relative redirect, so it works behind Hostinger's proxy.
  if (!job) return new Response(null, { status: 302, headers: { location: "/jobs", "cache-control": "no-store" } });
  await countOutsideClick().catch(() => {});
  return NextResponse.redirect(job.url, { status: 302, headers: { "cache-control": "no-store" } });
}
