"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useStore } from "@/lib/store";
import { toPublic } from "@/lib/privacy";
import { courseById, slabById } from "@/lib/config";
import { SCORE_LABELS, type ScoreKey } from "@/lib/types";
import { fmtDate, inr } from "@/lib/format";
import { Button, Card, Lock, ScoreBar, SkillTag, StatusPill, TierBadge } from "@/components/ui";

export default function Profile() {
  const { id } = useParams<{ id: string }>();
  const { ready, db, isUnlocked, toggleShortlist, requestVerification, myShortlist } = useStore();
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
            <div className="flex flex-wrap items-center gap-2"><StatusPill status={c.status} />{tested && ev && <TierBadge tier={ev.tier} />}</div>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight">{c.displayName}</h1>
            <p className="mt-1 text-slate-500">{c.role} · {c.experienceYears} yrs experience · {c.city}</p>
            <div className="mt-4 flex flex-wrap gap-1.5">{c.skills.map((s) => <SkillTag key={s}>{s}</SkillTag>)}</div>
          </Card>
          {tested && ev ? (
            <>
              <Card>
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold">Live evaluation scorecard</h2>
                  <p className="text-xs text-slate-500">{fmtDate(ev.date)} · {ev.evaluator}</p>
                </div>
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  {(Object.keys(SCORE_LABELS) as ScoreKey[]).map((k) => <ScoreBar key={k} label={SCORE_LABELS[k]} value={ev.scores[k]} />)}
                </div>
              </Card>
              <Card>
                <h2 className="text-lg font-bold">Evaluator notes</h2>
                {c.contact ? <p className="mt-2 text-slate-700">{ev.notes}</p> : (
                  <p className="mt-2 flex items-center gap-2 text-sm text-slate-500"><Lock /> Full notes unlock with contact details.</p>
                )}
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
              <p className="mt-2 text-sm text-slate-600">Skills above are self-declared. Ask us to test this profile and we&apos;ll prioritise their live interview. You&apos;ll see their badge, scores and salary slab once they pass.</p>
            </Card>
          )}
        </div>
        <aside className="space-y-4">
          <Card className={tested ? "border-emerald-200" : ""}>
            {tested && slab ? (
              <>
                <p className="text-xs font-semibold uppercase text-emerald-700">Verified salary slab</p>
                <p className="mt-1 text-2xl font-extrabold text-emerald-900">{slab.label}</p>
              </>
            ) : (
              <>
                <p className="text-xs font-semibold uppercase text-slate-500">Expected salary (self-declared)</p>
                <p className="mt-1 text-2xl font-extrabold">{inr(c.expectedSalary)} / month</p>
              </>
            )}
            <div className="mt-5 space-y-2">
              {tested ? (
                <>
                  <Button className="w-full" variant={shortlisted ? "secondary" : "primary"} onClick={() => toggleShortlist(c.id)}>{shortlisted ? "✓ In your shortlist" : "Add to shortlist"}</Button>
                  {shortlisted && <Link href="/employer/shortlist" className="block text-center text-sm font-semibold text-amber-700 underline">Unlock contact in shortlist →</Link>}
                </>
              ) : c.status === "Untested" ? (
                <Button className="w-full" variant="gold" onClick={() => requestVerification(c.id)}>Request verification ({c.verificationRequests} so far)</Button>
              ) : (
                <p className="rounded-xl bg-orange-50 p-3 text-center text-sm text-orange-800">Interview scheduled. Badge coming soon.</p>
              )}
            </div>
          </Card>
          <Card>
            <p className="flex items-center gap-2 text-sm font-semibold"><Lock /> Contact details</p>
            {c.contact ? (
              <div className="mt-2 space-y-1 text-sm">
                <p>{c.contact.phone}</p><p>{c.contact.email}</p><p className="text-slate-500">{c.contact.currentEmployer}</p>
              </div>
            ) : <p className="mt-2 text-sm text-slate-500">{tested ? "Unlock after shortlisting." : "Hidden until this profile is tested."}</p>}
          </Card>
        </aside>
      </div>
    </div>
  );
}
