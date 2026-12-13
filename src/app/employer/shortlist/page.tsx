"use client";
import Link from "next/link";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { toPublic } from "@/lib/privacy";
import { BRAND, PLACEMENT_FEE_PCT, REPLACEMENT_DAYS, UNLOCK_FEE, slabById } from "@/lib/config";
import { fmtDate, inr } from "@/lib/format";
import { Button, Card, Lock, PageHeader, SkillTag, TierBadge } from "@/components/ui";

export default function Shortlist() {
  const { ready, db, toggleShortlist, unlock, markHired, isUnlocked, hiringFor, myShortlist, companyAccess } = useStore();
  const [paying, setPaying] = useState<string | null>(null);
  const [agree, setAgree] = useState(false);
  const [ctc, setCtc] = useState<Record<string, number>>({});
  if (!ready) return null;

  const rows = myShortlist
    .map((s) => ({ s, c: db.candidates.find((c) => c.id === s.candidateId) }))
    .filter((r) => r.c && r.c.status === "Tested")
    .map((r) => ({ s: r.s, p: toPublic(r.c!, isUnlocked(r.c!.id)) }));

  const payingRow = rows.find((r) => r.p.id === paying);

  return (
    <div>
      <PageHeader eyebrow="Employer" title="Your shortlist"
        sub={`Unlock a tested candidate's name, phone, email and resume for ${inr(UNLOCK_FEE)}. The fee is fully adjusted against the placement fee when you hire.`} />
      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          {rows.length === 0 && (
            <Card className="text-center text-slate-500">
              No one shortlisted yet. <Link href="/talent" className="font-semibold text-slate-900 underline">Browse verified accountants</Link>
            </Card>
          )}
          {rows.map(({ s, p }) => {
            const slab = slabById(p.evaluation?.slabId)!;
            const annual = ctc[p.id] ?? ((slab.min + slab.max) / 2) * 12;
            const fee = Math.round((annual * PLACEMENT_FEE_PCT) / 100);
            return (
              <Card key={p.id} className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      {p.evaluation && <TierBadge tier={p.evaluation.tier} />}
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">{s.status}</span>
                    </div>
                    <h3 className="mt-2 text-lg font-semibold">{p.displayName}</h3>
                    <p className="text-sm text-slate-500">{p.role} · {p.experienceYears} yrs · {p.city} · {slab.label}</p>
                  </div>
                  {s.status === "Shortlisted" && (
                    <div className="flex gap-2">
                      <Button variant="ghost" onClick={() => toggleShortlist(p.id)}>Remove</Button>
                      <Button variant="gold" disabled={companyAccess !== "active"} onClick={() => { setPaying(p.id); setAgree(false); }}>Unlock for {inr(UNLOCK_FEE)}</Button>
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">{p.skills.map((x) => <SkillTag key={x}>{x}</SkillTag>)}</div>
                {p.contact ? (
                  <div className="grid gap-3 rounded-xl bg-emerald-50 p-4 text-sm sm:grid-cols-2">
                    <p>📞 <a className="font-semibold" href={`tel:${p.contact.phone}`}>{p.contact.phone}</a></p>
                    <p>✉️ <a className="font-semibold" href={`mailto:${p.contact.email}`}>{p.contact.email}</a></p>
                    <p>🏢 {p.contact.currentEmployer || "Not shared"}</p>
                    <p>📄 <Link href={`/resume/${p.id}`} className="font-semibold underline">Resume &amp; verified documents</Link></p>
                    {p.evaluation && <p className="sm:col-span-2 text-slate-700"><b>Evaluator notes:</b> {p.evaluation.notes}</p>}
                  </div>
                ) : (
                  <p className="flex items-center gap-2 rounded-xl bg-slate-50 p-3 text-sm text-slate-500"><Lock /> Contact details and resume are locked.</p>
                )}
                {s.status !== "Shortlisted" && hiringFor(p.id) && (
                  <Link href={`/employer/hiring/${hiringFor(p.id)!.id}`} className="flex items-center justify-between rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-800">
                    <span>Hiring card · {hiringFor(p.id)!.stage}</span><span>Schedule, chat & track →</span>
                  </Link>
                )}
                {s.status === "Unlocked" && !hiringFor(p.id) && (
                  <div className="flex flex-wrap items-end justify-between gap-3 rounded-xl border border-slate-200 p-4">
                    <div className="space-y-1">
                      <label className="block">Offered annual CTC (₹)</label>
                      <input type="number" step={10000} value={annual} onChange={(e) => setCtc({ ...ctc, [p.id]: Number(e.target.value) })} />
                    </div>
                    <div className="text-sm">
                      <p>Placement fee ({PLACEMENT_FEE_PCT}%): <b>{inr(fee)}</b></p>
                      <p>Less unlock fee paid: <b>−{inr(UNLOCK_FEE)}</b></p>
                      <p className="text-base">Balance on hire: <b>{inr(Math.max(0, fee - UNLOCK_FEE))}</b></p>
                    </div>
                    <Button onClick={() => markHired(p.id)}>Mark as hired</Button>
                  </div>
                )}
                {s.status === "Hired" && (
                  <p className="rounded-xl bg-slate-900 p-3 text-sm text-white">🎉 Hired. {REPLACEMENT_DAYS}-day free replacement guarantee is active{s.unlockedAt ? ` (unlocked ${fmtDate(s.unlockedAt)})` : ""}.</p>
                )}
              </Card>
            );
          })}
        </div>

        <aside className="space-y-4">
          <Card>
            <h2 className="font-semibold">How fees work</h2>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li><b className="text-slate-900">{inr(UNLOCK_FEE)} shortlist / unlock fee</b> per candidate. Gets you name, phone, email, resume and full evaluator notes.</li>
              <li><b className="text-slate-900">{PLACEMENT_FEE_PCT}% of annual CTC</b> (about one month&apos;s salary) when you hire.</li>
              <li>The {inr(UNLOCK_FEE)} is <b className="text-slate-900">fully adjusted</b> against the placement fee.</li>
              <li><b className="text-slate-900">{REPLACEMENT_DAYS}-day replacement guarantee:</b> if the hire leaves or is let go for performance, we find a replacement at no extra fee.</li>
              <li>Hiring an unlocked candidate outside {BRAND} still attracts the placement fee under the agreement.</li>
            </ul>
          </Card>
        </aside>
      </div>

      {payingRow && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/50 p-4" onClick={() => setPaying(null)}>
          <Card className="w-full max-w-md space-y-4" >
            <div onClick={(e) => e.stopPropagation()} className="space-y-4">
              <h2 className="text-lg font-semibold">Unlock {payingRow.p.displayName}</h2>
              <div className="rounded-xl bg-slate-50 p-4 text-sm">
                <div className="flex justify-between"><span>Shortlist / unlock fee</span><b>{inr(UNLOCK_FEE)}</b></div>
                <div className="flex justify-between text-slate-500"><span>Adjusted against placement fee</span><span>Yes</span></div>
              </div>
              <label className="flex items-start gap-2 text-sm font-normal">
                <input type="checkbox" className="mt-1" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
                I agree to the placement terms: {PLACEMENT_FEE_PCT}% of annual CTC on hire, {inr(UNLOCK_FEE)} adjusted, {REPLACEMENT_DAYS}-day replacement guarantee, no hiring outside the platform.
              </label>
              <div className="flex justify-end gap-2">
                <Button variant="ghost" onClick={() => setPaying(null)}>Cancel</Button>
                <Button variant="gold" disabled={!agree} onClick={() => { unlock(payingRow.p.id); setPaying(null); }}>Pay {inr(UNLOCK_FEE)} (demo)</Button>
              </div>
              <p className="text-xs text-slate-500">Demo mode: no real payment is taken. Razorpay checkout comes in the live version.</p>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
