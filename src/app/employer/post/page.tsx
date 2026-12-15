"use client";
import Link from "next/link";
import { RoleOptions } from "@/components/RoleOptions";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { toPublic } from "@/lib/privacy";
import { SALARY_SLABS } from "@/lib/config";
import { BADGE_TIERS, type BadgeTier, type Requirement, type Skill } from "@/lib/types";
import { fmtDate } from "@/lib/format";
import { Button, Card, PageHeader, cx } from "@/components/ui";
import { CandidateCard } from "@/components/CandidateCard";

const SKILLS: Skill[] = ["Tally", "Busy", "GST", "TDS", "Book Closing", "Reconciliation", "Excel"];

export default function PostRequirement() {
  const { db, addRequirement, toggleShortlist, isUnlocked, company, myShortlist, companyAccess } = useStore();
  const [f, setF] = useState({
    company: company?.name ?? "", city: company?.city ?? "", role: "Accountant", tier: "Any" as BadgeTier | "Any", slabId: "s40",
    skills: ["Tally", "GST", "TDS"] as Skill[], openings: 1, urgency: "Immediate" as Requirement["urgency"], contactName: company?.contactName ?? "", phone: company?.phone ?? "",
  });
  const [posted, setPosted] = useState(false);
  const mine = (db.requirements ?? []).filter((r) => r.companyId === company?.id);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF({ ...f, [k]: v });
  const valid = f.company && f.city && f.contactName && /^[+\d\s-]{10,}$/.test(f.phone);

  const matches = useMemo(() => db.candidates
    .filter((c) => c.status === "Tested" && c.evaluation)
    .filter((c) => f.tier === "Any" || c.evaluation!.tier === f.tier)
    .filter((c) => c.expectedSalary <= SALARY_SLABS.find((s) => s.id === f.slabId)!.max)
    .map((c) => ({ c, score: f.skills.filter((s) => c.skills.includes(s)).length }))
    .filter((x) => x.score >= Math.min(2, f.skills.length))
    .sort((a, b) => b.score - a.score)
    .map((x) => toPublic(x.c, isUnlocked(x.c.id))), [db.candidates, f.tier, f.slabId, f.skills, isUnlocked]);

  return (
    <div>
      <PageHeader eyebrow="For employers" title="Post a job"
        sub="Your job goes live for accountants to apply, and we show matching tested accountants right away." />
      <div className="grid gap-8 lg:grid-cols-[1fr_1.2fr]">
        <Card className="space-y-4 self-start">
          {posted ? (
            <div className="space-y-3 py-6 text-center">
              <p className="text-4xl">✓</p>
              <h2 className="text-xl font-bold">Your job is live</h2>
              <p className="text-sm text-slate-600">Accountants can now see it on their Jobs page and apply. Applications arrive on your hiring board. Meanwhile, shortlist the matches on the right.</p>
              <Button variant="secondary" onClick={() => setPosted(false)}>Post another</Button>
            </div>
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <F label="Company / CA firm"><input value={f.company} readOnly className="bg-slate-50" /></F>
                <F label="City"><input value={f.city} onChange={(e) => set("city", e.target.value)} /></F>
                <F label="Role"><select value={f.role} onChange={(e) => set("role", e.target.value)}><RoleOptions current={f.role} /></select></F>
                <F label="Openings"><input type="number" min={1} max={20} value={f.openings} onChange={(e) => set("openings", Number(e.target.value))} /></F>
                <F label="Budget (salary slab)"><select value={f.slabId} onChange={(e) => set("slabId", e.target.value)}>{SALARY_SLABS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></F>
                <F label="Minimum badge"><select value={f.tier} onChange={(e) => set("tier", e.target.value as BadgeTier | "Any")}><option>Any</option>{BADGE_TIERS.map((t) => <option key={t}>{t}</option>)}</select></F>
              </div>
              <F label="Must-have skills">
                <div className="flex flex-wrap gap-2">
                  {SKILLS.map((s) => (
                    <button key={s} type="button" onClick={() => set("skills", f.skills.includes(s) ? f.skills.filter((x) => x !== s) : [...f.skills, s])}
                      className={cx("rounded-full px-3 py-1 text-sm ring-1", f.skills.includes(s) ? "bg-slate-900 text-white ring-slate-900" : "bg-white ring-slate-300")}>{s}</button>
                  ))}
                </div>
              </F>
              <F label="How soon?">
                <div className="flex flex-wrap gap-2">
                  {(["Immediate", "Within 30 days", "Exploring"] as const).map((u) => (
                    <button key={u} type="button" onClick={() => set("urgency", u)} className={cx("rounded-full px-3 py-1 text-sm ring-1", f.urgency === u ? "bg-amber-400 font-semibold ring-amber-500" : "bg-white ring-slate-300")}>{u}</button>
                  ))}
                </div>
              </F>
              <div className="grid gap-3 sm:grid-cols-2">
                <F label="Your name"><input value={f.contactName} onChange={(e) => set("contactName", e.target.value)} /></F>
                <F label="Mobile"><input placeholder="+91 98xxx xxxxx" value={f.phone} onChange={(e) => set("phone", e.target.value)} /></F>
              </div>
              <Button className="w-full" disabled={!valid || companyAccess !== "active"} onClick={() => { addRequirement({ ...f, companyId: company?.id ?? "" }); setPosted(true); }}>Publish job</Button>
            </>
          )}
          {mine.length > 0 && (
            <div className="border-t border-slate-100 pt-4">
              <p className="mb-2 text-xs font-semibold uppercase text-slate-500">Your job posts</p>
              <ul className="space-y-2 text-sm text-slate-600">
                {mine.map((r) => {
                  const apps = db.hirings.filter((h) => h.requirementId === r.id).length;
                  return (
                    <li key={r.id} className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2">
                      <span>{r.openings}× {r.role} · {r.city} · {SALARY_SLABS.find((s) => s.id === r.slabId)?.label} · {fmtDate(r.createdAt)}</span>
                      <Link href="/employer/hiring" className="shrink-0 font-semibold text-slate-900 underline">{apps} applicant{apps === 1 ? "" : "s"}</Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </Card>

        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold">{matches.length} tested match{matches.length === 1 ? "" : "es"} right now</h2>
            <Link href="/talent" className="text-sm font-semibold text-amber-700">Browse all →</Link>
          </div>
          {matches.length === 0 ? (
            <Card className="border-dashed text-center text-sm text-slate-500">No exact matches yet. Submit the requirement and we&apos;ll prioritise testing candidates that fit.</Card>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {matches.map((c) => <CandidateCard key={c.id} c={c} shortlisted={myShortlist.some((s) => s.candidateId === c.id)} onShortlist={() => toggleShortlist(c.id)} />)}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function F({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="flex flex-col gap-1.5"><label>{label}</label>{children}</div>;
}
