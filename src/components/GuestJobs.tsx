import { AREA } from "@/lib/focus";
import type { OutsideJob } from "@/lib/outsideJobs";
import type { PublicJob } from "@/server/publicJobs";
import Link from "next/link";
import { JobSearch } from "./JobSearch";
import { OutsideJobs } from "./OutsideJobs";
import { PublicJobCard } from "./PublicJobCard";
import { Card, GlowPanel, GoldText, actionClass } from "./ui";

const CITY_ALIAS: Record<string, RegExp> = { Gurugram: /gurugram|gurgaon/i, Noida: /^(?!.*greater).*noida/i };

/** /jobs for visitors who aren't logged in. */
export function GuestJobs({ jobs, outside, q, city }: { jobs: PublicJob[]; outside: Omit<OutsideJob, "url">[]; q: string; city: string }) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const inCity = (c: string) => !city || (CITY_ALIAS[city]?.test(c) ?? c.toLowerCase().includes(city.toLowerCase()));
  const list = jobs.filter((j) => inCity(j.city) && words.every((w) => `${j.role} ${j.company} ${j.city} ${j.skills.join(" ")}`.toLowerCase().includes(w)));
  return (
    <div className="space-y-8">
      <GlowPanel className="!px-4 py-8 sm:!px-12 sm:py-12">
        <h1 className="t-title">Accounts and finance jobs in <GoldText>{AREA}</GoldText></h1>
        <p className="t-body mt-2 text-slate-300">Free for job seekers. Log in to apply with your resume.</p>
        <div className="mt-6"><JobSearch q={q} city={city} /></div>
      </GlowPanel>
      {(list.length > 0 || !outside.length) && <p className="t-small text-slate-600">{list.length} job{list.length === 1 ? "" : "s"}</p>}
      {list.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2">{list.map((j) => <PublicJobCard key={j.id} j={j} />)}</div>
      ) : outside.length > 0 ? null : (
        <Card className="space-y-4 text-center">
          <p className="t-card">{q || city ? "No jobs match this search." : "No open jobs right now."}</p>
          <p className="t-small text-slate-600">Create a free profile so employers can find you when they start hiring.</p>
          <Link href="/login" className={actionClass("navy", "page")}>Create free profile</Link>
        </Card>
      )}
      <OutsideJobs city={city} q={q} initial={outside} />
    </div>
  );
}
