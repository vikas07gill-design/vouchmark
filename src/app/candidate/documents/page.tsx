"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { addDays } from "@/lib/engine";
import { salaryVerifiedOf, shareOpen } from "@/lib/privacy";
import { fmtDate, todayISO } from "@/lib/format";
import { DOC_FOLDERS, DOC_LABELS, ID_KINDS, JOB_DOC_KINDS, isIdDoc, type DocKind, type DocMeta, type Job, type Resume } from "@/lib/types";
import { Button, Card, PageHeader, cx } from "@/components/ui";
import { DocChip, DocUpload } from "@/components/Docs";

const EMPTY: Resume = { summary: "", education: [], jobs: [], certifications: [], languages: [], docs: {} };
const uid = (p: string) => `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
const monthLabel = (ym?: string) => {
  if (!ym) return "";
  const [y, m] = ym.split("-").map(Number);
  return new Date(y, (m || 1) - 1, 1).toLocaleDateString("en-IN", { month: "short", year: "numeric" });
};
const ID_HINT: Partial<Record<DocKind, string>> = {
  aadhaar: "Please upload a masked Aadhaar (only the last 4 digits showing). You can download it from the UIDAI website.",
  pan: "Used only to confirm your name and date of birth.",
};
const HINT: Partial<Record<DocKind, string>> = {
  joining: "Upload it with I Joined on your dashboard and the company only has to confirm.",
  payslip: "Once our team checks a salary slip, your profile gets a “Payslip verified” tick.",
  form16: "Proof of salary and tax for past years.",
};

export default function MyDocuments() {
  const { ready, me, db, updateCandidate } = useStore();
  // Latest resume, so uploads that finish at the same time don't overwrite each other.
  const latest = useRef<Resume>(EMPTY);
  if (!ready || !me) return null;
  const r = me.resume ?? EMPTY;
  latest.current = r;
  const today = todayISO();
  const saveResume = (next: (cur: Resume) => Resume) => {
    latest.current = next(latest.current);
    updateCandidate(me.id, { resume: latest.current });
  };
  const addDoc = (m: DocMeta) => saveResume((cur) => ({ ...cur, docs: { ...cur.docs, [m.id]: m } }));
  const patchDoc = (id: string, p: Partial<DocMeta>) => saveResume((cur) => ({ ...cur, docs: { ...cur.docs, [id]: { ...cur.docs[id], ...p } } }));
  /** Delete a document and unlink it from any job or degree that points at it. */
  const removeDoc = (id: string) => {
    saveResume((cur) => {
      const docs = { ...cur.docs };
      delete docs[id];
      return {
      ...cur, docs,
      jobs: cur.jobs.map((j) => ({ ...j, docIds: Object.fromEntries(Object.entries(j.docIds).filter(([, v]) => v !== id)) })),
      education: cur.education.map((e) => (e.certDocId === id ? { ...e, certDocId: undefined } : e)),
      };
    });
  };
  const jobOf = (docId: string) => r.jobs.find((j) => Object.values(j.docIds).includes(docId));
  const companies = [...new Map(db.hirings.filter((h) => h.candidateId === me.id && h.stage !== "Applied").map((h) => [h.companyId, h.company])).entries()];
  const docs = Object.values(r.docs).filter((m) => m.kind !== "photo" && !isIdDoc(m.kind));
  const idDocs = Object.values(r.docs).filter((m) => isIdDoc(m.kind));
  const salaryOk = salaryVerifiedOf(me);

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Job seeker" title="My Documents"
        sub="Documents for each past job, ID proof for verification, Form 16 and certificates in one safe place. Everything is optional, and nothing here is ever shown publicly." />
      <Card className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm text-slate-600">
          <p><b>Private</b> documents are seen only by you and our team. <b>Normal</b> documents are also seen by companies that unlock your verified profile.</p>
          <p className="mt-1">You can also share one document with one company for a set number of days.</p>
        </div>
        <span className={cx("rounded-full px-3 py-1 text-sm font-semibold ring-1", salaryOk ? "bg-emerald-50 text-emerald-800 ring-emerald-200" : "bg-slate-50 text-slate-500 ring-slate-200")}>
          {salaryOk ? "✓ Payslip verified" : "Payslip not verified yet"}
        </span>
      </Card>

      <WorkExperience r={r} today={today} companies={companies} onSave={saveResume} onPatch={patchDoc} onRemove={removeDoc} />

      <Card className="space-y-3">
        <div>
          <h2 className="text-lg font-bold">🪪 ID proof for verification <span className="text-sm font-normal text-slate-400">(optional)</span></h2>
          <p className="text-sm text-slate-600">Aadhaar, PAN and other ID proofs are always <b>private</b>. Only our team sees them, to confirm you are who you say you are. A company sees one only if you share it with them yourself.</p>
        </div>
        <div className="grid gap-3 lg:grid-cols-3">
          {ID_KINDS.map((kind) => {
            const have = idDocs.filter((m) => m.kind === kind);
            return (
              <div key={kind} className="space-y-2 rounded-2xl border border-slate-200 p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold">{DOC_LABELS[kind]}</p>
                  {have.length === 0 && <DocUpload kind={kind} label="Upload" onUploaded={(m) => addDoc({ ...m, private: true })} />}
                </div>
                {ID_HINT[kind] && have.length === 0 && <p className="text-xs text-slate-500">{ID_HINT[kind]}</p>}
                {have.map((m) => (
                  <DocRow key={m.id} m={m} today={today} companies={companies} lockPrivate
                    onPatch={(p) => patchDoc(m.id, p)} onRemove={() => removeDoc(m.id)} />
                ))}
              </div>
            );
          })}
        </div>
      </Card>

      <h2 className="pt-2 text-lg font-bold">All documents by type</h2>
      <div className="grid gap-6 lg:grid-cols-2">
        {DOC_FOLDERS.map((kind) => {
          const inFolder = docs.filter((m) => m.kind === kind);
          return (
            <Card key={kind} className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-bold">📁 {DOC_LABELS[kind]} <span className="text-sm font-normal text-slate-400">({inFolder.length})</span></h2>
                <DocUpload kind={kind} label="Upload" onUploaded={(m) => addDoc({ ...m, private: kind === "payslip" || kind === "form16" })} />
              </div>
              {HINT[kind] && <p className="text-xs text-slate-500">{HINT[kind]}</p>}
              {inFolder.length === 0 && <p className="text-sm text-slate-400">Nothing here yet.</p>}
              {inFolder.map((m) => (
                <DocRow key={m.id} m={m} today={today} companies={companies} job={jobOf(m.id)}
                  onPatch={(p) => patchDoc(m.id, p)} onRemove={() => removeDoc(m.id)} />
              ))}
            </Card>
          );
        })}
      </div>
      <p className="text-center text-sm text-slate-500">Documents linked to a job or degree are also on your <Link href="/candidate/resume" className="font-semibold underline">resume page</Link>.</p>
    </div>
  );
}

type RowProps = { m: DocMeta; today: string; companies: [string, string][]; job?: Job; lockPrivate?: boolean; onPatch: (p: Partial<DocMeta>) => void; onRemove: () => void };

function DocRow({ m, today, companies, job, lockPrivate, onPatch, onRemove }: RowProps) {
  const [co, setCo] = useState(companies[0]?.[0] ?? "");
  const [days, setDays] = useState(15);
  const shares = (m.shares ?? []).filter((s) => s.until >= today);
  return (
    <div className="space-y-2 rounded-2xl border border-slate-200 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <DocChip m={m} onRemove={onRemove} />
        <span className="text-xs text-slate-400">{m.name} · {fmtDate(m.uploadedAt)}{job && ` · ${job.company || "Job"}`}</span>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-xs">
        {lockPrivate ? (
          <span className="press rounded-full bg-slate-900 px-3 py-1 font-semibold text-white">🔒 Always private</span>
        ) : (
          <button onClick={() => onPatch({ private: !m.private })} className={cx("rounded-full px-3 py-1 font-semibold ring-1", m.private ? "bg-slate-900 text-white ring-slate-900" : "bg-white ring-slate-300")}>
            {m.private ? "🔒 Private" : "👁 Normal"}
          </button>
        )}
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
          <button className="press rounded-full bg-slate-900 px-3 py-1 font-semibold text-white disabled:bg-slate-300" disabled={!co || shareOpen(m, co, today)}
            onClick={() => onPatch({ shares: [...(m.shares ?? []).filter((x) => x.companyId !== co), { companyId: co, company: companies.find(([id]) => id === co)![1], until: addDays(today, days - 1) }] })}>
            Share
          </button>
        </div>
      )}
    </div>
  );
}

/** Past jobs, newest first. Adding a job opens its document slots right away; every slot is optional. */
function WorkExperience({ r, today, companies, onSave, onPatch, onRemove }: {
  r: Resume; today: string; companies: [string, string][];
  onSave: (next: (cur: Resume) => Resume) => void; onPatch: (id: string, p: Partial<DocMeta>) => void; onRemove: (id: string) => void;
}) {
  const blank = { company: "", title: "", from: "", to: "" };
  const [draft, setDraft] = useState<typeof blank | null>(null);
  const [open, setOpen] = useState<string | undefined>(undefined);
  const jobs = [...r.jobs].sort((a, b) => (b.to || "9999").localeCompare(a.to || "9999") || b.from.localeCompare(a.from));
  const shown = open ?? jobs[0]?.id;

  const addJob = () => {
    if (!draft) return;
    const job: Job = { id: uid("job"), company: draft.company.trim(), title: draft.title.trim(), from: draft.from, to: draft.to, duties: "", docIds: {} };
    onSave((cur) => ({ ...cur, jobs: [...cur.jobs, job] }));
    setDraft(null);
    setOpen(job.id);
  };
  const attach = (j: Job, kind: (typeof JOB_DOC_KINDS)[number], m: DocMeta) =>
    onSave((cur) => ({ ...cur, docs: { ...cur.docs, [m.id]: { ...m, private: kind === "payslip" } }, jobs: cur.jobs.map((x) => (x.id === j.id ? { ...x, docIds: { ...x.docIds, [kind]: m.id } } : x)) }));

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">💼 Work experience documents <span className="text-sm font-normal text-slate-400">(optional)</span></h2>
          <p className="text-sm text-slate-600">Add each past job. Its document slots open below it: joining letter, salary slip, experience letter and relieving letter. Upload whichever you have.</p>
        </div>
        {!draft && <Button variant="secondary" onClick={() => setDraft(blank)}>+ Add a past job</Button>}
      </div>

      {draft && (
        <div className="space-y-3 rounded-2xl border border-amber-300 bg-amber-50/40 p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <input placeholder="Company name" value={draft.company} onChange={(e) => setDraft({ ...draft, company: e.target.value })} />
            <input placeholder="Job title" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
            <div className="flex flex-col gap-1"><label className="text-xs">Joined</label><input type="month" value={draft.from} onChange={(e) => setDraft({ ...draft, from: e.target.value })} /></div>
            <div className="flex flex-col gap-1"><label className="text-xs">Left (empty = still working here)</label><input type="month" value={draft.to} onChange={(e) => setDraft({ ...draft, to: e.target.value })} /></div>
          </div>
          <div className="flex gap-2">
            <Button onClick={addJob} disabled={!draft.company.trim()}>Save job and add documents</Button>
            <Button variant="secondary" onClick={() => setDraft(null)}>Cancel</Button>
          </div>
        </div>
      )}

      {jobs.length === 0 && !draft && <p className="text-sm text-slate-400">No jobs added yet. Jobs you add here also show on your resume.</p>}

      {jobs.map((j) => {
        const isOpen = shown === j.id;
        const count = JOB_DOC_KINDS.filter((k) => j.docIds[k] && r.docs[j.docIds[k]!]).length;
        return (
          <div key={j.id} className={cx("rounded-2xl border", isOpen ? "border-slate-900" : "border-slate-200")}>
            <button type="button" onClick={() => setOpen(isOpen ? "" : j.id)} className="flex w-full flex-wrap items-center justify-between gap-2 p-4 text-left">
              <span>
                <span className="font-semibold">{j.company || "Unnamed company"}</span>
                <span className="text-sm text-slate-500"> · {j.title || "Job"}</span>
                <span className="block text-xs text-slate-400">{monthLabel(j.from) || "Start date?"} to {j.to ? monthLabel(j.to) : "present"}{j.verifiedBy && " · ✓ verified on platform"}</span>
              </span>
              <span className="flex items-center gap-2 text-xs text-slate-500">
                {count} of {j.to ? 4 : 3} documents
                <span className="text-base">{isOpen ? "▴" : "▾"}</span>
              </span>
            </button>
            {isOpen && (
              <div className="space-y-2 border-t border-slate-200 p-4">
                {JOB_DOC_KINDS.map((k) => {
                  if (k === "relieving" && !j.to && !j.docIds[k]) return null;
                  const id = j.docIds[k];
                  const m = id ? r.docs[id] : undefined;
                  return m ? (
                    <DocRow key={k} m={m} today={today} companies={companies} onPatch={(p) => onPatch(m.id, p)} onRemove={() => onRemove(m.id)} />
                  ) : (
                    <div key={k} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-dashed border-slate-200 p-3">
                      <span className="text-sm text-slate-600">{DOC_LABELS[k]} <span className="text-xs text-slate-400">· optional{k === "payslip" ? " · stays private" : ""}</span></span>
                      <DocUpload kind={k} label="Upload" onUploaded={(doc) => attach(j, k, doc)} />
                    </div>
                  );
                })}
                {!j.to && <p className="text-xs text-slate-400">Add the date you left to upload a relieving letter.</p>}
              </div>
            )}
          </div>
        );
      })}
    </Card>
  );
}
