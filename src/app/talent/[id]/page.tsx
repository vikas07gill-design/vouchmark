"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useStore } from "@/lib/store";
import { salaryVerifiedOf, toPublic } from "@/lib/privacy";
import { courseById, slabById, FREE_NOW, unlockFeeFor } from "@/lib/config";
import { scoreLabels, type ScoreKey } from "@/lib/types";
import { isFinanceRole } from "@/lib/roles";
import { fmtDate, inr, priceTag } from "@/lib/format";
import { useState } from "react";
import { Button, Card, Lock, ScoreBar, SkillTag, StatusPill, TierBadge } from "@/components/ui";
import { UnlockDialog, UnverifiedNote } from "@/components/UnlockDialog";

export default function Profile() {
  const { id } = useParams<{ id: string }>();
  const { ready, db, isUnlocked, toggleShortlist, requestVerification, myShortlist, role, canUnlock, unlockUntil } = useStore();
  const [paying, setPaying] = useState(false);
  if (!ready) return null;
  const raw = db.candidates.find((c) => c.id === id);
  if (!raw) return <Card className="text-center text-slate-500">Profile not found. <Link href="/talent" className="underline">Back to talent</Link></Card>;
  const c = toPublic(raw, isUnlocked(raw.id));
  const ev = c.evaluation;
  const slab = slabById(ev?.slabId);
  const tested = c.status === "Tested";
  const shortlisted = myShortlist.some((s) => s.candidateId === c.id);

  return (
    <div className="space-y-6">
      <Link href="/talent" className="text-sm text-slate-500 hover:text-slate-900">← All profiles</Link>
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Card>
            <div className="flex flex-wrap items-center gap-2"><StatusPill status={c.status} />{tested && ev && <TierBadge tier={ev.tier} />}{salaryVerifiedOf(raw) && <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200">₹ Payslip verified</span>}</div>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight">{c.displayName}</h1>
            <p className="mt-1 text-slate-500">{c.role} · {c.experienceYears} yrs experience · {c.city}</p>
            <div className="mt-4 flex flex-wrap gap-1.5">{c.skills.map((s) => <SkillTag key={s}>{s}</SkillTag>)}</div>
            {!tested && <UnverifiedNote className="mt-4" />}
          </Card>
          {tested && ev ? (
            <>
              <Card>
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold">Live evaluation scorecard</h2>
                  <p className="text-xs text-slate-500">{fmtDate(ev.date)} · {ev.evaluator}</p>
                </div>
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  {(Object.keys(scoreLabels(isFinanceRole(c.role))) as ScoreKey[]).map((k) => <ScoreBar key={k} label={scoreLabels(isFinanceRole(c.role))[k]} value={ev.scores[k]} />)}
                </div>
              </Card>
              <Card>
                <h2 className="text-lg font-bold">Evaluator notes</h2>
                <p className="mt-2 text-slate-700">{ev.notes}</p>
              </Card>
              {c.gaps.length > 0 && (
                <Card>
                  <h2 className="text-lg font-bold">Currently upskilling</h2>
                  <ul className="mt-2 space-y-1 text-sm text-slate-600">
                    {c.gaps.map((g) => <li key={g.courseId}>• {courseById(g.courseId).title} <span className="text-slate-400">({g.mode.replace("-", " ")})</span></li>)}
                  </ul>
                </Card>
              )}
            </>
          ) : (
            <Card className="border-dashed bg-slate-50">
              <h2 className="text-lg font-bold">Not tested yet</h2>
              <p className="mt-2 text-sm text-slate-600">Skills above are self-declared. Ask us to test this profile and we&apos;ll prioritise their live interview. You&apos;ll see their badge, scores and market salary standard once they pass.</p>
            </Card>
          )}
        </div>
        <aside className="space-y-4">
          <Card className={tested ? "border-emerald-200" : ""}>
            <p className="text-xs font-semibold uppercase text-slate-500">Expected in-hand salary</p>
            <p className="mt-1 text-2xl font-extrabold">{inr(c.expectedSalary)} / month</p>
            {tested && slab && <p className="mt-1 text-sm text-slate-500">Market standard for this profile: <b className="text-slate-700">{slab.label}</b>. Shown for reference only.</p>}
            <div className="mt-5 space-y-2">
              {role === "company" && !c.contact && (
                <Button className="w-full" variant="gold" disabled={!canUnlock(c.id)} onClick={() => setPaying(true)}>
                  {unlockUntil(c.id) ? "Unlock again" : "Unlock mobile & email"} · {priceTag(unlockFeeFor(c.status))}
                </Button>
              )}
              {role === "company" && <Button className="w-full" variant={shortlisted ? "secondary" : "primary"} onClick={() => toggleShortlist(c.id)}>{shortlisted ? "✓ In your shortlist" : "Add to shortlist"}</Button>}
              {c.status === "Untested" ? (
                <Button className="w-full" variant="ghost" onClick={() => requestVerification(c.id)}>Ask us to test this profile ({c.verificationRequests} so far)</Button>
              ) : c.status === "Pending Review" ? (
                <p className="rounded-xl bg-orange-50 p-3 text-center text-sm text-orange-800">Interview scheduled. Badge coming soon.</p>
              ) : null}
            </div>
          </Card>
          <Card>
            <p className="flex items-center gap-2 text-sm font-semibold"><Lock /> Contact details</p>
            {c.contact ? (
              <div className="mt-2 space-y-1 text-sm">
                <p>{c.contact.phone}{c.contact.phoneVerified === false && <span className="ml-1 rounded bg-amber-100 px-1.5 text-[11px] font-semibold text-amber-800">mobile not verified</span>}</p><p>{c.contact.email}</p><p className="text-slate-500">{c.contact.currentEmployer}</p>
                {unlockUntil(c.id) && <p className="pt-1 text-xs text-slate-500">Open until {fmtDate(unlockUntil(c.id)!)}</p>}
              </div>
            ) : <p className="mt-2 text-sm text-slate-500">Mobile number and email are hidden. Unlock {FREE_NOW ? "free" : <>for {inr(unlockFeeFor(c.status))}</>} to see them for 30 days{unlockUntil(c.id) ? ` (your last unlock ended ${fmtDate(unlockUntil(c.id)!)})` : ""}.</p>}
          </Card>
        </aside>
      </div>
      {paying && <UnlockDialog c={c} onClose={() => setPaying(false)} />}
    </div>
  );
}
