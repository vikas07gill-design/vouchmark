"use client";
import Link from "next/link";
import { salaryVerifiedOf, type PublicCandidate } from "@/lib/privacy";
import { slabById, unlockFeeFor, UNLOCK_DAYS } from "@/lib/config";
import { inr } from "@/lib/format";
import { Button, Card, Lock, SkillTag, StatusPill, TierBadge, cx } from "./ui";

type Props = {
  c: PublicCandidate;
  shortlisted?: boolean;
  onShortlist?: () => void;
  onRequestVerification?: () => void;
  requested?: boolean;
};

export function CandidateCard({ c, shortlisted, onShortlist, onRequestVerification, requested }: Props) {
  const tested = c.status === "Tested";
  const slab = slabById(c.evaluation?.slabId);
  return (
    <Card className={cx("flex flex-col gap-4 transition hover:-translate-y-0.5 hover:shadow-lg", tested ? "border-emerald-200" : "border-dashed bg-slate-50/60")}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill status={c.status} />
            {tested && c.evaluation && <TierBadge tier={c.evaluation.tier} />}
            {salaryVerifiedOf(c) && <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200">₹ Salary verified</span>}
          </div>
          <Link href={`/talent/${c.id}`} className="mt-2 block font-semibold text-slate-900 hover:underline">{c.role}</Link>
          <p className="text-sm text-slate-500">
            {c.experienceYears} yrs exp · {c.city} · ID {c.id.toUpperCase()}
          </p>
        </div>
      </div>

      {tested && slab ? (
        <div className="rounded-xl bg-emerald-50 px-3 py-2">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700">Verified salary slab</p>
          <p className="font-semibold text-emerald-900">{slab.label}</p>
        </div>
      ) : (
        <div className="rounded-xl bg-slate-100 px-3 py-2">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Expected salary (self-declared)</p>
          <p className="font-semibold text-slate-700">{inr(c.expectedSalary)} / month</p>
        </div>
      )}

      <div>
        <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">{tested ? "Verified skills" : "Claimed skills (not verified)"}</p>
        <div className="flex flex-wrap gap-1.5">{c.skills.map((s) => <SkillTag key={s}>{s}</SkillTag>)}</div>
      </div>

      <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-500">
        <Lock />
        {c.contact ? (
          <span className="text-slate-800">{c.contact.fullName} · {c.contact.phone}</span>
        ) : (
          <span>Mobile &amp; email hidden · unlock for {inr(unlockFeeFor(c.status))} ({UNLOCK_DAYS} days)</span>
        )}
      </div>
      {!tested && (
        <p className="-mt-2 text-[11px] leading-snug text-amber-800">Unverified / Untested: skills and claims are self-declared and not yet checked in a live interview.</p>
      )}

      <div className="mt-auto flex gap-2">
        <Link href={`/talent/${c.id}`} className="inline-flex items-center rounded-full px-4 py-2 text-sm font-semibold text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50">View</Link>
        <Button variant={shortlisted ? "secondary" : "primary"} className="flex-1" onClick={onShortlist}>
          {shortlisted ? "✓ Shortlisted" : "Add to shortlist"}
        </Button>
      </div>
      {c.status === "Pending Review" ? (
        <p className="-mt-2 rounded-lg bg-orange-50 px-3 py-2 text-center text-xs font-medium text-orange-800">Interview scheduled. Badge coming soon.</p>
      ) : !tested && onRequestVerification ? (
        <button className="-mt-2 text-xs font-semibold text-amber-700 underline disabled:no-underline disabled:opacity-60" onClick={onRequestVerification} disabled={requested}>
          {requested ? "✓ Verification requested" : "Ask us to test this profile"}
        </button>
      ) : null}
    </Card>
  );
}
