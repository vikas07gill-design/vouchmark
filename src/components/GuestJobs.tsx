import { AREA, NCR_CITIES } from "@/lib/focus";
import type { PublicJob } from "@/server/publicJobs";
import Link from "next/link";
import { OutsideJobs } from "./OutsideJobs";
import { PublicJobCard } from "./PublicJobCard";
import { Card, PageHeader } from "./ui";

/** Search box shared by the homepage and the jobs page. Works without JavaScript. */
export function JobSearch({ q = "", city = "" }: { q?: string; city?: string }) {
  return (
    <form action="/jobs" className="flex flex-col gap-2 rounded-xl bg-white p-2 ring-1 ring-slate-300 sm:flex-row">
      <input name="q" defaultValue={q} aria-label="Job title or skill" placeholder="Job title or skill, e.g. Accountant, GST" className="min-w-0 flex-1 !border-0 !py-3 !text-base text-slate-900" />
      <select name="city" defaultValue={city} aria-label="City" className="!border-0 !py-3 !text-base text-slate-900 sm:w-44">
        <option value="">All {AREA}</option>
        {NCR_CITIES.map((c) => <option key={c}>{c}</option>)}
      </select>
      <button className="rounded-lg bg-amber-400 px-6 py-3 text-base font-semibold text-slate-950 hover:bg-amber-300">Search jobs</button>
    </form>
  );
}

const CITY_ALIAS: Record<string, RegExp> = { Gurugram: /gurugram|gurgaon/i, Noida: /^(?!.*greater).*noida/i };

/** /jobs for visitors who aren't logged in. */
export function GuestJobs({ jobs, q, city }: { jobs: PublicJob[]; q: string; city: string }) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const inCity = (c: string) => !city || (CITY_ALIAS[city]?.test(c) ?? c.toLowerCase().includes(city.toLowerCase()));
  const list = jobs.filter((j) => inCity(j.city) && words.every((w) => `${j.role} ${j.company} ${j.city} ${j.skills.join(" ")}`.toLowerCase().includes(w)));
  return (
    <div className="space-y-6">
      <PageHeader title={`Accounts and finance jobs in ${AREA}`} sub="Free for job seekers. Log in to apply with your resume." />
      <JobSearch q={q} city={city} />
      <p className="text-sm text-slate-500">{list.length} job{list.length === 1 ? "" : "s"}</p>
      {list.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2">{list.map((j) => <PublicJobCard key={j.id} j={j} />)}</div>
      ) : (
        <Card className="space-y-3 text-center">
          <p className="font-semibold">{q || city ? "No jobs match this search." : "No open jobs right now."}</p>
          <p className="text-sm text-slate-600">Create a free profile so employers can find you when they start hiring.</p>
          <Link href="/login" className="inline-block rounded-full bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white">Create free profile</Link>
        </Card>
      )}
      <OutsideJobs city={city} />
    </div>
  );
}
