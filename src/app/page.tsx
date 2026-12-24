import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { JobSearch } from "@/components/GuestJobs";
import { PublicJobCard } from "@/components/PublicJobCard";
import { BRAND, BROWSE_FEE, UNLOCK_FEE_VERIFIED, FREE_NOW } from "@/lib/config";
import { JOB_KINDS, jobKind } from "@/lib/jobKind";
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
  const [all, outside] = await Promise.all([publicJobs().catch(() => []), openPickedJobs().catch(() => [])]);
  const jobs = all.slice(0, 6);
  const picked = jobs.length ? 0 : outside.length;
  const titles = [...all.map((j) => j.role), ...outside.map((j) => j.title)];
  const kinds = JOB_KINDS.map((k) => ({ ...k, count: titles.filter((t) => jobKind(t).id === k.id).length })).filter((k) => k.count);

  return (
    <div className="space-y-16 sm:space-y-20">
      <section className="full-bleed -mt-6 bg-royal text-white sm:-mt-10">
       <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-10 sm:py-16 lg:grid-cols-[1.75fr_1fr]">
        <div>
        <h1 className="max-w-3xl text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">Accounts and finance jobs in {AREA}</h1>
        <p className="mt-4 max-w-2xl text-base text-royal-soft sm:text-lg">Show employers what you can do, not just what your resume says. Take a live skill test, earn a badge and apply for free.</p>
        <div className="mt-8 max-w-3xl"><JobSearch /></div>
        <p className="mt-5 text-sm text-royal-soft">
          Hiring? <Link href="/login?as=hire" className="font-semibold text-white underline underline-offset-4">Post a job for free</Link>
        </p>
        </div>
        {kinds.length > 0 && (
          <nav aria-label="Open jobs by kind" className="grid grid-cols-2 gap-3">
            {kinds.map((k) => (
              <Link key={k.id} href={`/jobs?kind=${k.id}`} className={`flex min-h-32 flex-col justify-between rounded-2xl p-4 transition hover:-translate-y-0.5 sm:min-h-40 sm:p-5 ${k.solid}`}>
                <span className="text-4xl font-extrabold tracking-tight sm:text-5xl">{k.count}<span className="ml-1.5 text-base font-bold tracking-normal">job{k.count === 1 ? "" : "s"}</span></span>
                <span className="font-bold leading-snug">{k.label}</span>
              </Link>
            ))}
          </nav>
        )}
       </div>
      </section>

      <section>
        <div className="mb-5 flex items-end justify-between gap-3">
          <h2 className="text-2xl font-bold tracking-tight">Latest jobs</h2>
          {jobs.length > 0 && <Link href="/jobs" className="text-sm font-semibold underline underline-offset-4">See all jobs</Link>}
        </div>
        {jobs.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2">{jobs.map((j) => <PublicJobCard key={j.id} j={j} />)}</div>
        ) : picked > 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-sun p-6">
            <div>
              <p className="font-semibold">{picked} open accounts job{picked === 1 ? "" : "s"} on company websites</p>
              <p className="mt-1 text-sm text-navy/85">In Noida, Gurugram and Delhi. Apply opens the company&apos;s own page.</p>
            </div>
            <Link href="/jobs" className="rounded-full bg-royal px-5 py-3 text-sm font-semibold text-white hover:bg-royal-dark">See jobs</Link>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-sun p-6">
            <div>
              <p className="font-semibold">No open jobs right now</p>
              <p className="mt-1 text-sm text-navy/85">Create a free profile so employers can find you when they start hiring.</p>
            </div>
            <Link href="/login" className="rounded-full bg-royal px-5 py-3 text-sm font-semibold text-white hover:bg-royal-dark">Create free profile</Link>
          </div>
        )}
      </section>

      <section className="grid gap-5 md:grid-cols-2">
        <Steps title="If you are looking for a job" tone="bg-royal-soft" cta="Create free profile" href="/login" steps={[
          ["Make your profile", "Upload your old resume PDF and we fill in the details."],
          ["Take the skill test", "A 45-minute live interview on real accounts work. It is free."],
          ["Apply and get found", "Your phone number and email stay hidden until an employer unlocks them."],
        ]} />
        <Steps title="If you are hiring" tone="bg-brand-soft" cta="Hire accountants" href="/login?as=hire" steps={[
          ["Register your company", "We check your GST details, usually within one working day."],
          ["Post jobs for free", FREE_NOW ? "Or search every tested profile yourself. That is free too." : `Or browse every tested profile yourself for ${inr(BROWSE_FEE)} a month.`],
          ["Unlock and hire", FREE_NOW ? "Open a person's mobile number and email, free. You pay a joining fee only when someone joins you." : `Open a tested person's mobile number and email for ${inr(UNLOCK_FEE_VERIFIED)}.`],
        ]} />
      </section>

      <section className="rounded-2xl bg-leaf p-6 text-white sm:p-10">
        <h2 className="text-2xl font-bold tracking-tight">What the skill test covers</h2>
        <p className="mt-2 max-w-2xl text-leaf-soft">An evaluator watches the person do the work on a video call and scores each area out of 5.</p>
        <ul className="mt-6 grid gap-x-8 gap-y-3 sm:grid-cols-2 lg:grid-cols-4">
          {Object.values(SCORE_LABELS).map((l) => <li key={l} className="flex items-center gap-2.5 text-sm font-semibold"><svg viewBox="0 0 20 20" className="h-5 w-5 shrink-0 text-sun" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 10.5l4 4 8-9" /></svg>{l}</li>)}
        </ul>
        <Link href="/about" className="mt-6 inline-block text-sm font-semibold underline underline-offset-4">How testing and pricing work</Link>
      </section>
    </div>
  );
}

function Steps({ title, steps, cta, href, tone }: { title: string; steps: [string, string][]; cta: string; href: string; tone: string }) {
  return (
    <div className={`flex flex-col items-start rounded-2xl p-6 sm:p-8 ${tone}`}>
      <h2 className="text-2xl font-bold tracking-tight">{title}</h2>
      <ol className="mb-6 mt-5 space-y-5">
        {steps.map(([t, d], i) => (
          <li key={t} className="flex gap-4">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-royal text-sm font-bold text-white">{i + 1}</span>
            <div><p className="font-semibold">{t}</p><p className="mt-0.5 text-sm text-navy/80">{d}</p></div>
          </li>
        ))}
      </ol>
      <Link href={href} className="mt-auto inline-block rounded-full bg-royal px-5 py-3 text-sm font-semibold text-white hover:bg-royal-dark">{cta}</Link>
    </div>
  );
}
