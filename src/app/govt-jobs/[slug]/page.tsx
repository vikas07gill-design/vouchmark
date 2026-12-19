import type { Metadata } from "next";
import Link from "next/link";
import { BRAND } from "@/lib/config";
import { fmtDate } from "@/lib/format";
import { KEEP_CLOSED_DAYS, daysLeft, govtStatus, idFromSlug } from "@/lib/govtJobs";
import { Card } from "@/components/ui";
import { GovtStatusPill } from "@/components/GovtJobs";
import { ShareGovtJob } from "@/components/ShareGovtJob";
import { govtJob } from "@/server/govtJobs";

type Props = { params: Promise<{ slug: string }> };

async function load(slug: string) {
  const j = await govtJob(idFromSlug(slug)).catch(() => undefined);
  return j && daysLeft(j.lastDate) >= -KEEP_CLOSED_DAYS ? j : undefined;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const j = await load((await params).slug);
  if (!j) return { title: `Government job not found · ${BRAND}` };
  return {
    title: `${j.title}${j.posts ? ` – ${j.posts.toLocaleString("en-IN")} posts` : ""} · Last date ${fmtDate(j.lastDate)} · ${BRAND}`,
    description: `${j.org}. ${j.qualification ? `Qualification: ${j.qualification}. ` : ""}Last date ${fmtDate(j.lastDate)}. Official apply link and notification.`.slice(0, 300),
  };
}

export default async function GovtJobPage({ params }: Props) {
  const j = await load((await params).slug);
  if (!j) {
    return (
      <Card className="mx-auto max-w-lg space-y-2 text-center">
        <h1 className="text-xl font-bold">Notice not found</h1>
        <p className="text-sm text-slate-600">This government job notice may have closed or been removed.</p>
        <Link href="/govt-jobs" className="font-semibold text-amber-700 underline">See all government jobs</Link>
      </Card>
    );
  }
  const st = govtStatus(j);
  const rows: [string, string][] = [
    ["Department", j.org],
    ["Category", j.category],
    ["Where", j.state],
    ["Total posts", j.posts ? j.posts.toLocaleString("en-IN") : "See notification"],
    ["Qualification", j.qualification],
    ["Age limit", j.ageLimit],
    ["Application fee", j.fee],
    ["Pay", j.salary],
    ["Selection", j.selection],
  ];
  const dates: [string, string][] = [
    ["Apply from", j.startDate ? fmtDate(j.startDate) : ""],
    ["Last date", fmtDate(j.lastDate)],
    ["Exam date", j.examDate ? fmtDate(j.examDate) : ""],
  ];
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link href="/govt-jobs" className="text-sm font-semibold text-slate-500 hover:text-slate-800">← All government jobs</Link>
      <Card className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <GovtStatusPill j={j} />
          {j.forAccountants && <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-900">Good for accountants</span>}
        </div>
        <p className="text-sm font-semibold text-slate-500">{j.org}</p>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{j.title}</h1>
        <div className="flex flex-wrap gap-2 pt-1">
          {st !== "closed" && <a href={j.applyUrl} target="_blank" rel="noopener nofollow" className="press rounded-full bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white">Apply on official site ↗</a>}
          {j.notificationUrl && <a href={j.notificationUrl} target="_blank" rel="noopener nofollow" className="press rounded-full border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold">Official notification ↗</a>}
          <ShareGovtJob title={j.title} lastDate={fmtDate(j.lastDate)} />
        </div>
        {st === "closed" && <p className="text-sm font-semibold text-slate-600">Applications for this notice have closed.</p>}
      </Card>

      <Card>
        <h2 className="mb-3 text-lg font-bold">Important dates</h2>
        <dl className="grid gap-3 sm:grid-cols-3">
          {dates.filter(([, v]) => v).map(([k, v]) => (
            <div key={k} className="rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-200"><dt className="text-xs font-semibold text-slate-500">{k}</dt><dd className="font-bold">{v}</dd></div>
          ))}
        </dl>
      </Card>

      <Card>
        <h2 className="mb-3 text-lg font-bold">Eligibility and details</h2>
        <dl className="divide-y divide-slate-100">
          {rows.filter(([, v]) => v).map(([k, v]) => (
            <div key={k} className="grid gap-1 py-2.5 sm:grid-cols-[10rem_1fr]"><dt className="text-sm font-semibold text-slate-500">{k}</dt><dd className="text-sm">{v}</dd></div>
          ))}
        </dl>
        {j.details && (
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-slate-700">{j.details.split("\n").map((d) => d.replace(/^[-•*]\s*/, "").trim()).filter(Boolean).map((d, i) => <li key={i}>{d}</li>)}</ul>
        )}
      </Card>

      <p className="text-center text-xs text-slate-500">Check every detail in the official notification before you apply. {BRAND} is not a government website and never charges for government job forms.</p>
    </div>
  );
}
