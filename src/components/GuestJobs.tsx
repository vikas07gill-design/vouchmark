import { JOB_KINDS, jobKind, type JobKind } from "@/lib/jobKind";
import { AREA, NCR_CITIES } from "@/lib/focus";
import type { OutsideJob } from "@/lib/outsideJobs";
import type { PublicJob } from "@/server/publicJobs";
import Link from "next/link";
import { OutsideJobs } from "./OutsideJobs";
import { PublicJobCard } from "./PublicJobCard";
import { Card, cx } from "./ui";

/** Search box shared by the homepage and the jobs page. Works without JavaScript. */
export function JobSearch({ q = "", city = "" }: { q?: string; city?: string }) {
  return (
    <form action="/jobs" className="flex flex-col gap-2 rounded-xl bg-white p-2 ring-1 ring-slate-300 sm:flex-row">
      <input name="q" defaultValue={q} aria-label="Job title or skill" placeholder="Job title or skill, e.g. Accountant, GST" className="min-w-0 flex-1 !border-0 !py-3 !text-base text-navy" />
      <select name="city" defaultValue={city} aria-label="City" className="!border-0 !py-3 !text-base text-navy sm:w-40">
        <option value="">All {AREA}</option>
        {NCR_CITIES.map((c) => <option key={c}>{c}</option>)}
      </select>
      <button className="rounded-lg bg-brand px-6 py-3 text-base font-semibold text-navy hover:bg-brand-dark">Search jobs</button>
    </form>
  );
}

const CITY_ALIAS: Record<string, RegExp> = { Gurugram: /gurugram|gurgaon/i, Noida: /^(?!.*greater).*noida/i };

/** /jobs for visitors who aren't logged in. */
export function GuestJobs({ jobs, outside, q, city, kind }: { jobs: PublicJob[]; outside: Omit<OutsideJob, "url">[]; q: string; city: string; kind?: JobKind }) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const inCity = (c: string) => !city || (CITY_ALIAS[city]?.test(c) ?? c.toLowerCase().includes(city.toLowerCase()));
  const list = jobs.filter((j) => inCity(j.city) && (!kind || jobKind(j.role).id === kind) && words.every((w) => `${j.role} ${j.company} ${j.city} ${j.skills.join(" ")}`.toLowerCase().includes(w)));
  return (
    <div className="space-y-6">
      <section className="full-bleed -mt-6 bg-royal text-white sm:-mt-10">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:py-12">
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-4xl">Accounts and finance jobs in {AREA}</h1>
          <p className="mt-2 text-sm text-royal-soft sm:text-base">Free for job seekers. Log in to apply with your resume.</p>
          <div className="mt-6"><JobSearch q={q} city={city} /></div>
          <nav aria-label="Kind of job" className="mt-5 flex flex-wrap gap-2">
            {[{ id: undefined, label: "All jobs", solid: "bg-white text-navy" }, ...JOB_KINDS].map((k) => {
              const p = new URLSearchParams({ ...(q && { q }), ...(city && { city }), ...(k.id && { kind: k.id }) }).toString();
              return <Link key={k.label} href={p ? `/jobs?${p}` : "/jobs"} aria-current={k.id === kind ? "page" : undefined} className={cx("rounded-lg px-3.5 py-2.5 text-sm font-bold", k.solid, k.id === kind && "ring-3 ring-white ring-offset-2 ring-offset-royal")}>{k.label}</Link>;
            })}
          </nav>
        </div>
      </section>
      {(list.length > 0 || !outside.length) && <p className="text-sm text-slate-500">{list.length} job{list.length === 1 ? "" : "s"}</p>}
      {list.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2">{list.map((j) => <PublicJobCard key={j.id} j={j} />)}</div>
      ) : outside.length > 0 ? null : (
        <Card className="space-y-3 text-center">
          <p className="font-semibold">{q || city || kind ? "No jobs match this search." : "No open jobs right now."}</p>
          <p className="text-sm text-slate-600">Create a free profile so employers can find you when they start hiring.</p>
          <Link href="/login" className="inline-block rounded-full bg-royal px-4 py-2.5 text-sm font-semibold text-white">Create free profile</Link>
        </Card>
      )}
      <OutsideJobs city={city} kind={kind} q={q} initial={outside} />
    </div>
  );
}
