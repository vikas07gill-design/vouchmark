import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { JobSearch } from "@/components/GuestJobs";
import { PublicJobCard } from "@/components/PublicJobCard";
import { SampleProfile } from "@/components/SampleProfile";
import { GlowPanel, GoldText } from "@/components/ui";
import { BRAND, BROWSE_FEE, UNLOCK_FEE_VERIFIED, FREE_NOW } from "@/lib/config";
import { AREA } from "@/lib/focus";
import { inr } from "@/lib/format";
import { SCORE_LABELS } from "@/lib/types";
import { currentSession } from "@/server/auth";
import { openPickedJobs } from "@/server/outsideJobs";
import { publicJobs } from "@/server/publicJobs";

export const metadata: Metadata = {
  title: `${BRAND} · Accounts and finance jobs in ${AREA}`,
  description: `Find accountant, GST, TDS, audit and finance jobs in ${AREA}, or hire accountants who have passed a live skill test.`,
};

const HOME = { candidate: "/candidate/dashboard", company: "/employer/hiring", owner: "/admin" } as const;

/** Homepage for visitors. Logged-in people go straight to their own portal. */
export default async function Home() {
  const role = (await currentSession())?.role;
  if (role) redirect(HOME[role]);
  const jobs = (await publicJobs().catch(() => [])).slice(0, 6);
  const picked = jobs.length ? 0 : (await openPickedJobs().catch(() => [])).length;

  return (
    <div className="space-y-16 sm:space-y-20">
      <GlowPanel className="py-10 sm:py-16">
       <div className="grid items-center gap-10 lg:grid-cols-[1.7fr_1fr]">
        <div>
        <h1 className="max-w-3xl text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">Accounts and finance jobs in <GoldText>{AREA}</GoldText></h1>
        <p className="mt-4 max-w-2xl text-base text-slate-300 sm:text-lg">Show employers what you can do, not just what your resume says. Take a live skill test, earn a badge and apply for free.</p>
        <div className="mt-8 max-w-3xl"><JobSearch /></div>
        <p className="mt-5 text-sm text-slate-300">
          Hiring? <Link href="/login?as=hire" className="font-semibold text-white underline underline-offset-4">Post a job for free</Link>
        </p>
        </div>
        <SampleProfile className="hidden lg:block" />
       </div>
      </GlowPanel>

      <section>
        <div className="mb-5 flex items-end justify-between gap-3">
          <h2 className="text-2xl font-bold tracking-tight">Latest jobs</h2>
          {jobs.length > 0 && <Link href="/jobs" className="text-sm font-semibold underline underline-offset-4">See all jobs</Link>}
        </div>
        {jobs.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2">{jobs.map((j) => <PublicJobCard key={j.id} j={j} />)}</div>
        ) : picked > 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:px-8">
            <div>
              <p className="font-semibold">{picked} open accounts job{picked === 1 ? "" : "s"} on company websites</p>
              <p className="mt-1 text-sm text-slate-600">In Noida, Gurugram and Delhi. Apply opens the company&apos;s own page.</p>
            </div>
            <Link href="/jobs" className="rounded-full bg-brand px-5 py-3 text-sm font-semibold text-navy hover:bg-brand-dark">See jobs</Link>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:px-8">
            <div>
              <p className="font-semibold">No open jobs right now</p>
              <p className="mt-1 text-sm text-slate-600">Create a free profile so employers can find you when they start hiring.</p>
            </div>
            <Link href="/login" className="rounded-full bg-navy px-5 py-3 text-sm font-semibold text-white hover:bg-navy-light">Create free profile</Link>
          </div>
        )}
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        <Steps title="If you are looking for a job" cta="Create free profile" href="/login" steps={[
          ["Make your profile", "Upload your old resume PDF and we fill in the details."],
          ["Take the skill test", "A 45-minute live interview on real accounts work. It is free."],
          ["Apply and get found", "Your phone number and email stay hidden until an employer unlocks them."],
        ]} />
        <Steps title="If you are hiring" cta="Hire accountants" href="/login?as=hire" steps={[
          ["Register your company", "We check your GST details, usually within one working day."],
          ["Post jobs for free", FREE_NOW ? "Or search every tested profile yourself. That is free too." : `Or browse every tested profile yourself for ${inr(BROWSE_FEE)} a month.`],
          ["Unlock and hire", FREE_NOW ? "Open a person's mobile number and email, free. You pay a joining fee only when someone joins you." : `Open a tested person's mobile number and email for ${inr(UNLOCK_FEE_VERIFIED)}.`],
        ]} />
      </section>

      <GlowPanel className="py-8 sm:py-12">
        <h2 className="text-2xl font-bold tracking-tight">What the skill test covers</h2>
        <p className="mt-2 max-w-2xl text-slate-300">An evaluator watches the person do the work on a video call and scores each area out of 5.</p>
        <ul className="mt-6 grid gap-x-8 gap-y-3 sm:grid-cols-2 lg:grid-cols-4">
          {Object.values(SCORE_LABELS).map((l) => <li key={l} className="border-l-2 border-amber-400 pl-3 text-sm font-medium">{l}</li>)}
        </ul>
        <Link href="/about" className="mt-6 inline-block text-sm font-semibold underline underline-offset-4">How testing and pricing work</Link>
      </GlowPanel>
    </div>
  );
}

function Steps({ title, steps, cta, href }: { title: string; steps: [string, string][]; cta: string; href: string }) {
  return (
    <div className="flex flex-col items-start rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-8">
      <h2 className="text-2xl font-bold tracking-tight">{title}</h2>
      <ol className="mb-6 mt-5 space-y-5">
        {steps.map(([t, d], i) => (
          <li key={t} className="flex gap-4">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-100 font-bold text-amber-700">{i + 1}</span>
            <div><p className="font-semibold">{t}</p><p className="mt-0.5 text-sm text-slate-600">{d}</p></div>
          </li>
        ))}
      </ol>
      <Link href={href} className="mt-auto inline-block rounded-full bg-navy px-5 py-3 text-sm font-semibold text-white hover:bg-navy-light">{cta}</Link>
    </div>
  );
}
