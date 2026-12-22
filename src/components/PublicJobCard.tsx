import Link from "next/link";
import { slabById } from "@/lib/config";
import type { PublicJob } from "@/server/publicJobs";
import { Card, PostedAgo, SkillTag } from "./ui";

/** A job for visitors who aren't logged in. Applying asks them to log in first. */
export function PublicJobCard({ j }: { j: PublicJob }) {
  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-lg font-bold leading-snug">{j.role}</h3>
          <p className="text-sm text-slate-600">{j.company} · {j.city}</p>
        </div>
        <PostedAgo date={j.createdAt} className="shrink-0" />
      </div>
      <p className="font-semibold">{slabById(j.slabId)?.label}</p>
      {j.skills.length > 0 && <div className="flex flex-wrap gap-1.5">{j.skills.slice(0, 5).map((s) => <SkillTag key={s}>{s}</SkillTag>)}</div>}
      <div className="mt-auto flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
        <span className="text-xs text-slate-500">{j.openings} opening{j.openings > 1 ? "s" : ""} · {j.urgency}</span>
        <Link href="/login?next=/jobs" className="rounded-full bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700">Log in to apply</Link>
      </div>
    </Card>
  );
}
