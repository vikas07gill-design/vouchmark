import Link from "next/link";
import { slabById } from "@/lib/config";
import { jobKind } from "@/lib/jobKind";
import type { PublicJob } from "@/server/publicJobs";
import { Card, PostedAgo, SkillTag, cx } from "./ui";

/** Coloured top of a job card: the kind of accounts work and how old the post is. */
export function KindBar({ title, date }: { title: string; date?: string }) {
  const k = jobKind(title);
  return (
    <div className={cx("-mx-5 -mt-5 mb-2 flex min-h-11 items-center justify-between gap-3 px-5 py-2 sm:-mx-6 sm:-mt-6 sm:px-6", k.solid)}>
      <span className="text-sm font-bold">{k.label}</span>
      {date && <PostedAgo date={date} className="shrink-0 !bg-white !text-navy" />}
    </div>
  );
}

/** A job for visitors who aren't logged in. Applying asks them to log in first. */
export function PublicJobCard({ j }: { j: PublicJob }) {
  return (
    <Card className="flex flex-col gap-3 overflow-hidden">
      <KindBar title={j.role} date={j.createdAt} />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-lg font-bold leading-snug">{j.role}</h3>
          <p className="text-sm text-slate-600">{j.company} · {j.city}</p>
        </div>
      </div>
      <p className="font-semibold">{slabById(j.slabId)?.label}</p>
      {j.skills.length > 0 && <div className="flex flex-wrap gap-1.5">{j.skills.slice(0, 5).map((s) => <SkillTag key={s}>{s}</SkillTag>)}</div>}
      <div className="mt-auto flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
        <span className="text-xs text-slate-500">{j.openings} opening{j.openings > 1 ? "s" : ""} · {j.urgency}</span>
        <Link href="/login?next=/jobs" className="rounded-full bg-brand px-4 py-2.5 text-sm font-semibold text-navy hover:bg-brand-dark">Log in to apply</Link>
      </div>
    </Card>
  );
}
