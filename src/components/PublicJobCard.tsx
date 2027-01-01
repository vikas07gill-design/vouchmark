import Link from "next/link";
import { slabById } from "@/lib/config";
import type { PublicJob } from "@/server/publicJobs";
import { JobCard } from "./JobCard";
import { SkillTag, actionClass } from "./ui";

/** A job for visitors who aren't logged in. Applying asks them to log in first. */
export function PublicJobCard({ j }: { j: PublicJob }) {
  return (
    <JobCard
      title={j.role} company={j.company} place={j.city} postedAt={j.createdAt} salary={slabById(j.slabId)?.label}
      note={`${j.openings} opening${j.openings > 1 ? "s" : ""} · ${j.urgency}`}
      action={<Link href="/login?next=/jobs" className={actionClass("gold")}>Log in to apply</Link>}
    >
      {j.skills.length > 0 && <div className="flex flex-wrap gap-2">{j.skills.slice(0, 5).map((s) => <SkillTag key={s}>{s}</SkillTag>)}</div>}
    </JobCard>
  );
}
