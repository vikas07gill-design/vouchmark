import Link from "next/link";
import { BRAND, DAILY_INTERVIEW_CAP, PLACEMENT_FEE_PCT, REPLACEMENT_DAYS, UNLOCK_FEE } from "@/lib/config";
import { CHAPTERS } from "@/lib/types";
import { inr } from "@/lib/format";
import { Card, TierBadge } from "@/components/ui";

export default function Home() {
  return (
    <div className="space-y-20">
      {/* Hero */}
      <section className="grid items-center gap-10 lg:grid-cols-2">
        <div>
          <p className="inline-flex rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">Chapter 1 · Accounting &amp; Finance · Now live in India</p>
          <h1 className="mt-4 text-4xl font-bold leading-tight tracking-tight text-slate-900 sm:text-5xl">
            Hire accountants who have <span className="text-amber-600">proved it</span>, not just claimed it.
          </h1>
          <p className="mt-4 text-lg text-slate-600">
            Every {BRAND} badge comes from a live observation interview on real GST, TDS, Tally, Busy and book-closing work.
            Each tested profile carries a verified salary slab, so you and the candidate agree on pay before the first call.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/talent" className="rounded-lg bg-slate-900 px-5 py-3 font-semibold text-white hover:bg-slate-800">Find verified accountants</Link>
            <Link href="/candidate/onboarding" className="rounded-lg bg-white px-5 py-3 font-semibold text-slate-900 ring-1 ring-slate-300 hover:bg-slate-50">I&apos;m an accountant, get verified</Link>
          </div>
          <p className="mt-4 text-sm text-slate-500">Focus role: mid-level accountants for <b>₹40,000–₹50,000 / month</b> at SMEs and CA firms.</p>
        </div>
        <Card className="space-y-4 border-emerald-200">
          <div className="flex items-center justify-between">
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200">✓ Tested &amp; Verified</span>
            <TierBadge tier="Top" />
          </div>
          <div>
            <p className="font-semibold">Senior Accountant · 6 yrs · Gurugram</p>
            <p className="text-sm text-slate-500">Evaluated 28 Nov 2026 · Live observation interview</p>
          </div>
          <div className="rounded-xl bg-emerald-50 px-3 py-2">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700">Verified salary slab</p>
            <p className="font-semibold text-emerald-900">₹40,000 – ₹50,000 / month</p>
          </div>
          <ul className="space-y-1 text-sm text-slate-700">
            <li>✓ Closed FY books independently for 3 SME clients</li>
            <li>✓ GSTR-2B vs books reconciliation &amp; ITC reversal</li>
            <li>✓ TDS 24Q/26Q filing and corrections</li>
          </ul>
        </Card>
      </section>

      {/* Tested vs untested */}
      <section>
        <h2 className="text-2xl font-bold">Two kinds of profiles. Always clearly marked.</h2>
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <Card className="border-dashed bg-slate-50">
            <p className="inline-flex rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-700">Untested</p>
            <h3 className="mt-3 text-lg font-semibold">Free listing</h3>
            <ul className="mt-2 space-y-1.5 text-sm text-slate-600">
              <li>• Anyone can list experience, tools and expected salary for free.</li>
              <li>• Employers see role, years, city, claimed skills and expected salary only.</li>
              <li>• Name, phone, email, resume and current employer stay <b>hidden</b>.</li>
              <li>• Like a profile? Click <b>Request verification</b> and we prioritise testing them.</li>
            </ul>
          </Card>
          <Card className="border-emerald-200">
            <p className="inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200">✓ Tested &amp; Verified</p>
            <h3 className="mt-3 text-lg font-semibold">Badged by a live interview</h3>
            <ul className="mt-2 space-y-1.5 text-sm text-slate-600">
              <li>• Scored on GST, TDS, Tally, Busy, reconciliation, book closing, communication and ownership.</li>
              <li>• Gets a badge tier and a locked, verified salary slab.</li>
              <li>• Evaluator notes show what they can actually do on their own.</li>
              <li>• Contact unlocks after a {inr(UNLOCK_FEE)} shortlist fee, adjusted against the placement fee.</li>
            </ul>
          </Card>
        </div>
      </section>

      {/* Tiers */}
      <section>
        <h2 className="text-2xl font-bold">Badge tiers</h2>
        <div className="mt-6 grid gap-6 md:grid-cols-3">
          {[
            { t: "Starting" as const, d: "Entry and junior execution. Accurate voucher entry, GSTR-1 prep, basic Tally.", slab: "₹20k–₹30k / month" },
            { t: "Mid" as const, d: "Core operations. Runs the monthly GST and TDS cycle and reconciliations with little supervision.", slab: "₹30k–₹50k / month" },
            { t: "Top" as const, d: "Strong ownership. Book closing, finalisation and audit support. Ready to run the accounts desk.", slab: "₹40k–₹50k+ / month" },
          ].map((x) => (
            <Card key={x.t}>
              <TierBadge tier={x.t} size="lg" />
              <p className="mt-3 text-sm text-slate-600">{x.d}</p>
              <p className="mt-3 text-sm font-semibold text-slate-900">Typical slab: {x.slab}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="grid gap-6 md:grid-cols-2">
        <Card>
          <h3 className="text-lg font-semibold">For accountants</h3>
          <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm text-slate-600">
            <li>Create a free profile with your tools and expected salary.</li>
            <li>Book a live observation interview (only {DAILY_INTERVIEW_CAP} slots a day).</li>
            <li>Get your badge, verified salary slab and evaluator notes.</li>
            <li>Gaps? Self-study or take a short course, then re-test to upgrade your badge.</li>
          </ol>
        </Card>
        <Card>
          <h3 className="text-lg font-semibold">For employers &amp; CA firms</h3>
          <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm text-slate-600">
            <li>Filter tested accountants by badge, salary slab, Tally/Busy and GST/TDS/closing skills.</li>
            <li>Shortlist and pay {inr(UNLOCK_FEE)} to unlock contact details and resume.</li>
            <li>Hire. Fee is {PLACEMENT_FEE_PCT}% of annual CTC (about one month&apos;s salary), with the {inr(UNLOCK_FEE)} already adjusted.</li>
            <li>Free replacement if the hire leaves within {REPLACEMENT_DAYS} days.</li>
          </ol>
        </Card>
      </section>

      {/* Roadmap */}
      <section>
        <h2 className="text-2xl font-bold">One platform, many departments</h2>
        <p className="mt-2 text-slate-600">We start with accounting because skills are testable and salaries are opaque. More chapters follow.</p>
        <div className="mt-6 grid gap-3 sm:grid-cols-5">
          {CHAPTERS.map((c, i) => (
            <div key={c.id} className={c.live ? "rounded-xl bg-slate-900 p-4 text-white" : "rounded-xl border border-dashed border-slate-300 p-4 text-slate-500"}>
              <p className="text-xs font-semibold uppercase">Chapter {i + 1}</p>
              <p className="mt-1 font-semibold">{c.label}</p>
              <p className="mt-1 text-xs">{c.live ? "Live now" : "Coming later"}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
