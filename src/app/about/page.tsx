import Link from "next/link";
import { BRAND, BROWSE_FEE, COUPON_VALUE, DAILY_INTERVIEW_CAP, DEFAULT_JOINING_FEE, REPLACEMENT_DAYS, UNLOCK_DAYS, UNLOCK_FEE_UNVERIFIED, UNLOCK_FEE_VERIFIED, joiningFeeLabel } from "@/lib/config";
import { CHAPTERS } from "@/lib/types";
import { inr } from "@/lib/format";
import { TierBadge } from "@/components/ui";

const FAQ = [
  ["How is a candidate tested?", "A 45-minute live observation interview on video. The candidate shares their screen and works through real GST returns, TDS entries, Tally or Busy vouchers and a closing scenario while our evaluator scores them."],
  ["What does the salary standard mean?", "Each job seeker sets their own expected in-hand salary. After the interview we also show the market standard salary for that skill level, for reference only, so both sides know where the market is."],
  ["Why are mobile numbers and emails hidden?", "To protect candidates and keep hiring on the platform. Mobile number and email stay hidden on every profile, verified or unverified, until an employer pays to unlock that profile."],
  [`What do employers pay?`, `${inr(BROWSE_FEE)} a month to browse all profiles. Unlocking mobile and email costs ${inr(UNLOCK_FEE_VERIFIED)} for a verified profile or ${inr(UNLOCK_FEE_UNVERIFIED)} for an unverified one, and stays open for ${UNLOCK_DAYS} days. When someone joins you, a joining fee applies (${joiningFeeLabel(DEFAULT_JOINING_FEE)}, about one month's salary).`],
  ["What is the joining coupon?", `When you join a company through ${BRAND}, press "I Joined" on your dashboard. Once the company confirms and settles its joining fee, you get a ${inr(COUPON_VALUE)} movie or food coupon, paid out of that fee.`],
  ["Is it free for accountants?", "Yes. Listing and the evaluation are free. Optional short courses help close skill gaps before a re-test."],
];

export default function Home() {
  return (
    <div className="space-y-24">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-[2rem] bg-slate-950 px-6 py-14 text-white sm:px-12 sm:py-20">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-amber-500/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 left-10 h-80 w-80 rounded-full bg-orange-600/20 blur-3xl" />
        <div className="relative grid items-center gap-12 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-amber-300 ring-1 ring-white/15">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Now live · Accounting &amp; Finance · India
            </p>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-6xl">
              Hire accountants who&apos;ve <span className="bg-gradient-to-r from-amber-300 to-orange-400 bg-clip-text text-transparent">proved it.</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg text-slate-300">
              Every {BRAND} badge comes from a live test on real GST, TDS, Tally, Busy and book-closing work, with the market salary standard shown for reference.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/login" className="press rounded-full bg-amber-400 [--press:#b45309] px-6 py-3 font-semibold text-slate-950 shadow-lg shadow-amber-500/20 hover:bg-amber-300">Find verified accountants →</Link>
              <Link href="/candidate/onboarding" className="rounded-full px-6 py-3 font-semibold text-white ring-1 ring-white/25 hover:bg-white/10">I&apos;m an accountant</Link>
            </div>
            <p className="mt-6 text-sm text-slate-400">Focus: mid-level accountants at <b className="text-white">₹40,000–₹50,000 / month</b></p>
          </div>
          <div className="rounded-3xl bg-white p-6 text-slate-900 shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">✓ Tested &amp; Verified</span>
              <TierBadge tier="Top" />
            </div>
            <p className="mt-4 text-lg font-bold">Senior Accountant</p>
            <p className="text-sm text-slate-500">6 yrs · Gurugram · Tally, GST, TDS, Closing</p>
            <div className="mt-4 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700">Market standard (reference)</p>
              <p className="text-2xl font-extrabold text-emerald-900">₹40k – ₹50k <span className="text-sm font-medium">/ month</span></p>
            </div>
            <div className="mt-4 space-y-2">
              {[["GST filing", 5], ["Book closing", 5], ["TDS returns", 4]].map(([l, v]) => (
                <div key={l as string} className="flex items-center gap-3 text-sm">
                  <span className="w-28 text-slate-600">{l}</span>
                  <div className="h-2 flex-1 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-emerald-500" style={{ width: `${(v as number) * 20}%` }} /></div>
                  <span className="w-6 text-right font-semibold">{v}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="-mt-12 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[["45 min", "live skill test per candidate"], [`${DAILY_INTERVIEW_CAP}/day`, "interviews, quality over volume"], ["8", "skills scored on every test"], [`${REPLACEMENT_DAYS} days`, "free replacement guarantee"]].map(([n, l]) => (
          <div key={l} className="rounded-2xl bg-white p-5 text-center shadow-sm ring-1 ring-slate-200">
            <p className="text-2xl font-extrabold text-slate-900">{n}</p>
            <p className="mt-1 text-xs text-slate-500">{l}</p>
          </div>
        ))}
      </section>

      {/* How it works */}
      <section>
        <SectionTitle eyebrow="How it works" title="From profile to hire in three steps" />
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {[
            ["1", "Accountant lists for free", "Experience, tools and expected salary. Shown to employers as an Unverified / Untested profile."],
            ["2", "We test them live", "Real GST, TDS, Tally/Busy and closing tasks. They earn a Starting, Mid or Top badge and see the market salary standard for their level."],
            ["3", "You shortlist and hire", `Browse for ${inr(BROWSE_FEE)}/month, unlock mobile and email for ${inr(UNLOCK_FEE_VERIFIED)} (verified) or ${inr(UNLOCK_FEE_UNVERIFIED)} (unverified), and hire.`],
          ].map(([n, t, d]) => (
            <div key={n} className="rounded-3xl bg-white p-7 ring-1 ring-slate-200">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-amber-100 font-bold text-amber-700">{n}</span>
              <h3 className="mt-4 text-lg font-bold">{t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Tested vs untested */}
      <section className="grid gap-6 md:grid-cols-2">
        <div className="rounded-3xl border-2 border-dashed border-slate-300 p-8">
          <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-700">Unverified / Untested</span>
          <h3 className="mt-4 text-xl font-bold">Self-declared profile</h3>
          <p className="mt-2 text-sm text-slate-600">Role, years, city, claimed skills and expected salary. Not checked in a live interview yet. Unlock mobile and email for {inr(UNLOCK_FEE_UNVERIFIED)}, open {UNLOCK_DAYS} days.</p>
        </div>
        <div className="rounded-3xl bg-gradient-to-br from-emerald-600 to-teal-700 p-8 text-white">
          <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold">✓ Tested &amp; Verified</span>
          <h3 className="mt-4 text-xl font-bold">Badge, scores and market salary standard</h3>
          <p className="mt-2 text-sm text-emerald-50">Scored on 8 skills by a live evaluator, with notes on what they can do on their own. Unlock mobile and email for {inr(UNLOCK_FEE_VERIFIED)}, open {UNLOCK_DAYS} days.</p>
        </div>
      </section>

      {/* Pricing */}
      <section>
        <SectionTitle eyebrow="Pricing for employers" title="Simple, pay-as-you-hire" />
        <div className="mt-10 grid gap-6 md:grid-cols-4">
          {[
            [inr(BROWSE_FEE), "per month", "Browse every verified and unverified profile. Mobile and email stay masked."],
            [inr(UNLOCK_FEE_VERIFIED), "per verified profile", `Reveals mobile number and email ID. Open for ${UNLOCK_DAYS} days.`],
            [inr(UNLOCK_FEE_UNVERIFIED), "per unverified profile", `Reveals mobile number and email ID. Open for ${UNLOCK_DAYS} days.`],
            ["Joining fee", joiningFeeLabel(DEFAULT_JOINING_FEE), `Only when someone joins you. The candidate gets a ${inr(COUPON_VALUE)} movie or food coupon from it.`],
          ].map(([n, u, d]) => (
            <div key={u} className="rounded-3xl bg-white p-7 ring-1 ring-slate-200">
              <p className="text-3xl font-extrabold">{n}</p>
              <p className="text-sm font-semibold text-amber-700">{u}</p>
              <p className="mt-3 text-sm text-slate-600">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Tiers */}
      <section>
        <SectionTitle eyebrow="Badge tiers" title="Know exactly what level you're hiring" />
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {[
            { t: "Starting" as const, d: "Accurate entries, GSTR-1 prep, basic Tally.", slab: "₹20k–₹30k" },
            { t: "Mid" as const, d: "Runs the monthly GST & TDS cycle and reconciliations.", slab: "₹30k–₹50k" },
            { t: "Top" as const, d: "Owns book closing, finalisation and audit support.", slab: "₹40k–₹50k+" },
          ].map((x) => (
            <div key={x.t} className="rounded-3xl bg-white p-7 ring-1 ring-slate-200 transition hover:-translate-y-1 hover:shadow-lg">
              <TierBadge tier={x.t} size="lg" />
              <p className="mt-4 text-sm text-slate-600">{x.d}</p>
              <p className="mt-4 text-2xl font-extrabold">{x.slab}<span className="text-sm font-medium text-slate-500"> / month</span></p>
            </div>
          ))}
        </div>
        <p className="mt-6 text-center text-sm text-slate-500">
          Want live numbers by city and experience? <Link href="/salary" className="font-semibold text-slate-900 underline">Open the Salary Guide</Link>
        </p>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-3xl">
        <SectionTitle eyebrow="FAQ" title="Questions we get asked" />
        <div className="mt-8 divide-y divide-slate-200 rounded-3xl bg-white ring-1 ring-slate-200">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group p-6">
              <summary className="flex cursor-pointer list-none items-center justify-between font-semibold">
                {q}<span className="text-slate-400 transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">{a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Roadmap + CTA */}
      <section className="rounded-[2rem] bg-gradient-to-br from-amber-400 to-orange-500 px-6 py-12 text-center sm:px-12">
        <h2 className="text-3xl font-extrabold text-slate-950">Need an accountant this month?</h2>
        <p className="mx-auto mt-3 max-w-xl text-slate-900/80">Tell us the role and budget. We&apos;ll match tested candidates or prioritise testing the right ones.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/employer/post" className="rounded-full bg-slate-950 px-6 py-3 font-semibold text-white hover:bg-slate-800">Post a requirement</Link>
          <Link href="/login" className="rounded-full bg-white/80 px-6 py-3 font-semibold text-slate-950 hover:bg-white">Browse talent</Link>
        </div>
        <div className="mx-auto mt-10 flex max-w-3xl flex-wrap justify-center gap-2">
          {CHAPTERS.map((c) => (
            <span key={c.id} className={c.live ? "rounded-full bg-slate-950 px-3 py-1 text-xs font-semibold text-white" : "rounded-full bg-white/40 px-3 py-1 text-xs font-medium text-slate-900"}>
              {c.label} {c.live ? "· live" : "· soon"}
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}

function SectionTitle({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div className="text-center">
      <p className="text-xs font-bold uppercase tracking-widest text-amber-600">{eyebrow}</p>
      <h2 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h2>
    </div>
  );
}
