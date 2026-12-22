"use client";
import Link from "next/link";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { toPublic } from "@/lib/privacy";
import { BRAND, REPLACEMENT_DAYS, UNLOCK_DAYS, UNLOCK_FEE_UNVERIFIED, UNLOCK_FEE_VERIFIED, joiningFeeLabel, slabById, unlockFeeFor, FREE_NOW } from "@/lib/config";
import { fmtDate, inr, todayISO } from "@/lib/format";
import { Button, Card, Lock, PageHeader, SkillTag, StatusPill, TierBadge } from "@/components/ui";
import { UnlockDialog, UnverifiedNote } from "@/components/UnlockDialog";

export default function Shortlist() {
  const { ready, db, toggleShortlist, isUnlocked, hiringFor, myShortlist, canUnlock, unlockUntil } = useStore();
  const [paying, setPaying] = useState<string | null>(null);
  if (!ready) return null;

  const rows = myShortlist
    .map((s) => ({ s, c: db.candidates.find((c) => c.id === s.candidateId) }))
    .filter((r) => r.c)
    .map((r) => ({ s: r.s, p: toPublic(r.c!, isUnlocked(r.c!.id)) }));
  const payingRow = rows.find((r) => r.p.id === paying);
  const today = todayISO();

  return (
    <div>
      <PageHeader eyebrow="Employer" title="Your shortlist"
        sub={`${FREE_NOW ? "Unlocking a mobile number and email is free right now." : `Unlock mobile number and email for ${inr(UNLOCK_FEE_VERIFIED)} (verified) or ${inr(UNLOCK_FEE_UNVERIFIED)} (unverified).`} Each unlock stays open for ${UNLOCK_DAYS} days.`} />
      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          {rows.length === 0 && (
            <Card className="text-center text-slate-500">
              No one shortlisted yet. <Link href="/talent" className="font-semibold text-slate-900 underline">Browse candidates</Link>
            </Card>
          )}
          {rows.map(({ s, p }) => {
            const slab = slabById(p.evaluation?.slabId);
            const until = unlockUntil(p.id);
            const expired = s.status === "Unlocked" && !p.contact;
            const h = hiringFor(p.id);
            return (
              <Card key={p.id} className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusPill status={p.status} />
                      {p.evaluation && <TierBadge tier={p.evaluation.tier} />}
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">{expired ? "Unlock ended" : s.status}</span>
                    </div>
                    <h3 className="mt-2 text-lg font-semibold">{p.displayName}</h3>
                    <p className="text-sm text-slate-500">{p.role} · {p.experienceYears} yrs · {p.city} · expects {inr(p.expectedSalary)}/month in hand{slab ? ` · market ${slab.label.replace(" / month", "")}` : ""}</p>
                  </div>
                  {(s.status === "Shortlisted" || expired) && (
                    <div className="flex gap-2">
                      {s.status === "Shortlisted" && <Button variant="ghost" onClick={() => toggleShortlist(p.id)}>Remove</Button>}
                      <Button variant="gold" disabled={!canUnlock(p.id)} onClick={() => setPaying(p.id)}>{expired ? "Unlock again" : "Unlock"} {FREE_NOW ? "free" : <>for {inr(unlockFeeFor(p.status))}</>}</Button>
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">{p.skills.map((x) => <SkillTag key={x}>{x}</SkillTag>)}</div>
                {p.status !== "Tested" && <UnverifiedNote />}
                {p.evaluation && <p className="text-sm text-slate-700"><b>Evaluator notes:</b> {p.evaluation.notes}</p>}
                {p.contact ? (
                  <div className="grid gap-3 rounded-xl bg-emerald-50 p-4 text-sm sm:grid-cols-2">
                    <p>📞 <a className="font-semibold" href={`tel:${p.contact.phone}`}>{p.contact.phone}</a>{p.contact.phoneVerified === false && <span className="ml-1 rounded bg-amber-100 px-1.5 text-[11px] font-semibold text-amber-800">mobile not verified</span>}</p>
                    <p>✉️ <a className="font-semibold" href={`mailto:${p.contact.email}`}>{p.contact.email}</a></p>
                    <p>🏢 {p.contact.currentEmployer || "Not shared"}</p>
                    {p.status === "Tested" && <p>📄 <Link href={`/resume/${p.id}`} className="font-semibold underline">Resume &amp; verified documents</Link></p>}
                    <p className="text-xs text-emerald-800 sm:col-span-2">
                      {s.status === "Hired" ? "Hired: contact stays open." : until ? `Open until ${fmtDate(until)} (${Math.max(0, Math.round((Date.parse(until) - Date.parse(today)) / 86400000)) + 1} days left)` : ""}
                    </p>
                  </div>
                ) : (
                  <p className="flex items-center gap-2 rounded-xl bg-slate-50 p-3 text-sm text-slate-500">
                    <Lock /> {expired && until ? `Your ${UNLOCK_DAYS}-day unlock ended on ${fmtDate(until)}. Unlock again to see mobile and email.` : "Mobile number and email are hidden."}
                  </p>
                )}
                {s.status !== "Shortlisted" && h && (
                  <Link href={`/employer/hiring/${h.id}`} className="flex items-center justify-between rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-800">
                    <span>Hiring card · {h.stage}</span><span>Schedule, chat & track →</span>
                  </Link>
                )}
                {s.status === "Hired" && (
                  <p className="rounded-xl bg-slate-900 p-3 text-sm text-white">Hired. {REPLACEMENT_DAYS}-day free replacement guarantee is active.</p>
                )}
              </Card>
            );
          })}
        </div>

        <aside className="space-y-4">
          <Card>
            <h2 className="font-semibold">{FREE_NOW ? "Free right now" : "How fees work"}</h2>
            {FREE_NOW ? <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>No fee to post jobs, search profiles or open contacts.</li>
              <li><b className="text-slate-900">Joining fee</b> ({joiningFeeLabel(db.joiningFee)}) only when someone joins you through {BRAND}, also if you hire them outside the site.</li>
              <li>Each unlock shows the mobile number and email for {UNLOCK_DAYS} days. You can unlock again.</li>
              <li><b className="text-slate-900">{REPLACEMENT_DAYS}-day replacement guarantee</b> on verified hires.</li>
            </ul> : <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li><b className="text-slate-900">{inr(UNLOCK_FEE_VERIFIED)} per verified profile</b> or <b className="text-slate-900">{inr(UNLOCK_FEE_UNVERIFIED)} per unverified profile</b>. Shows mobile number and email for {UNLOCK_DAYS} days.</li>
              <li><b className="text-slate-900">Joining fee</b> ({joiningFeeLabel(db.joiningFee)}) when someone joins you through {BRAND}.</li>
              <li><b className="text-slate-900">{REPLACEMENT_DAYS}-day replacement guarantee</b> on verified hires.</li>
              <li>Hiring an unlocked candidate outside {BRAND} still attracts the joining fee under the agreement.</li>
            </ul>}
            <Link href="/employer/billing-and-unlocks" className="mt-4 block text-sm font-semibold text-amber-700 underline">{FREE_NOW ? "See all your unlocks →" : "See your plan and all unlocks →"}</Link>
          </Card>
        </aside>
      </div>
      {payingRow && <UnlockDialog c={payingRow.p} onClose={() => setPaying(null)} />}
    </div>
  );
}
