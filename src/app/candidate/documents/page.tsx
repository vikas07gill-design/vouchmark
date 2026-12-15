"use client";
import Link from "next/link";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { addDays } from "@/lib/engine";
import { salaryVerifiedOf, shareOpen } from "@/lib/privacy";
import { fmtDate, todayISO } from "@/lib/format";
import { DOC_FOLDERS, DOC_LABELS, type DocKind, type DocMeta, type Resume } from "@/lib/types";
import { Card, PageHeader, cx } from "@/components/ui";
import { DocChip, DocUpload } from "@/components/Docs";

const EMPTY: Resume = { summary: "", education: [], jobs: [], certifications: [], languages: [], docs: {} };
const HINT: Partial<Record<DocKind, string>> = {
  joining: "Upload it with I Joined on your dashboard and the company only has to confirm.",
  payslip: "Once our team checks a salary slip, your profile gets a “Payslip verified” tick.",
  form16: "Proof of salary and tax for past years.",
};

export default function MyDocuments() {
  const { ready, me, db, updateCandidate } = useStore();
  if (!ready || !me) return null;
  const r = me.resume ?? EMPTY;
  const today = todayISO();
  const save = (docs: Record<string, DocMeta>) => updateCandidate(me.id, { resume: { ...r, docs } });
  const patchDoc = (id: string, p: Partial<DocMeta>) => save({ ...r.docs, [id]: { ...r.docs[id], ...p } });
  const companies = [...new Map(db.hirings.filter((h) => h.candidateId === me.id && h.stage !== "Applied").map((h) => [h.companyId, h.company])).entries()];
  const docs = Object.values(r.docs).filter((m) => m.kind !== "photo");
  const salaryOk = salaryVerifiedOf(me);

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Job seeker" title="My Documents"
        sub="Joining letters, salary slips, relieving letters, Form 16 and certificates in one safe place. Nothing here is ever shown publicly." />
      <Card className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm text-slate-600">
          <p><b>Private</b> documents are seen only by you and our team. <b>Normal</b> documents are also seen by companies that unlock your verified profile.</p>
          <p className="mt-1">You can also share one document with one company for a set number of days.</p>
        </div>
        <span className={cx("rounded-full px-3 py-1 text-sm font-semibold ring-1", salaryOk ? "bg-emerald-50 text-emerald-800 ring-emerald-200" : "bg-slate-50 text-slate-500 ring-slate-200")}>
          {salaryOk ? "✓ Payslip verified" : "Payslip not verified yet"}
        </span>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {DOC_FOLDERS.map((kind) => {
          const inFolder = docs.filter((m) => m.kind === kind);
          return (
            <Card key={kind} className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-bold">📁 {DOC_LABELS[kind]} <span className="text-sm font-normal text-slate-400">({inFolder.length})</span></h2>
                <DocUpload kind={kind} label="Upload" onUploaded={(m) => save({ ...r.docs, [m.id]: { ...m, private: kind === "payslip" || kind === "form16" } })} />
              </div>
              {HINT[kind] && <p className="text-xs text-slate-500">{HINT[kind]}</p>}
              {inFolder.length === 0 && <p className="text-sm text-slate-400">Nothing here yet.</p>}
              {inFolder.map((m) => (
                <DocRow key={m.id} m={m} today={today} companies={companies}
                  onPatch={(p) => patchDoc(m.id, p)}
                  onRemove={() => { const next = { ...r.docs }; delete next[m.id]; save(next); }} />
              ))}
            </Card>
          );
        })}
      </div>
      <p className="text-center text-sm text-slate-500">Documents linked to a job or degree are also on your <Link href="/candidate/resume" className="font-semibold underline">resume page</Link>.</p>
    </div>
  );
}

function DocRow({ m, today, companies, onPatch, onRemove }: { m: DocMeta; today: string; companies: [string, string][]; onPatch: (p: Partial<DocMeta>) => void; onRemove: () => void }) {
  const [co, setCo] = useState(companies[0]?.[0] ?? "");
  const [days, setDays] = useState(15);
  const shares = (m.shares ?? []).filter((s) => s.until >= today);
  return (
    <div className="space-y-2 rounded-2xl border border-slate-200 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <DocChip m={m} onRemove={onRemove} />
        <span className="text-xs text-slate-400">{m.name} · {fmtDate(m.uploadedAt)}</span>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <button onClick={() => onPatch({ private: !m.private })} className={cx("rounded-full px-3 py-1 font-semibold ring-1", m.private ? "bg-slate-900 text-white ring-slate-900" : "bg-white ring-slate-300")}>
          {m.private ? "🔒 Private" : "👁 Normal"}
        </button>
        {shares.map((s) => (
          <span key={s.companyId} className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-amber-900 ring-1 ring-amber-200">
            Shared with {s.company} until {fmtDate(s.until)}
            <button className="ml-1 text-amber-700" title="Stop sharing" onClick={() => onPatch({ shares: (m.shares ?? []).filter((x) => x.companyId !== s.companyId) })}>✕</button>
          </span>
        ))}
      </div>
      {companies.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span>Share with</span>
          <select value={co} onChange={(e) => setCo(e.target.value)} className="text-xs">
            {companies.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select>
          <span>for</span>
          <select value={days} onChange={(e) => setDays(Number(e.target.value))} className="text-xs">
            {[3, 7, 15, 30].map((d) => <option key={d} value={d}>{d} days</option>)}
          </select>
          <button className="rounded-full bg-slate-900 px-3 py-1 font-semibold text-white disabled:bg-slate-300" disabled={!co || shareOpen(m, co, today)}
            onClick={() => onPatch({ shares: [...(m.shares ?? []).filter((x) => x.companyId !== co), { companyId: co, company: companies.find(([id]) => id === co)![1], until: addDays(today, days - 1) }] })}>
            Share
          </button>
        </div>
      )}
    </div>
  );
}
