"use client";
import { PointsInput } from "@/components/PointsInput";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { putFile } from "@/lib/files";
import { todayISO } from "@/lib/format";
import type { Candidate, DocMeta, Education, Job, Resume } from "@/lib/types";
import { kb } from "@/lib/files";
import { Button, Card, PageHeader } from "@/components/ui";
import { DocChip, DocUpload } from "@/components/Docs";
import { ResumeView } from "@/components/ResumeView";
import { PhotoCropper } from "@/components/PhotoCropper";
import { SharePanel } from "@/components/SharePanel";
import { ResumeImport, pendingImport } from "@/components/ResumeImport";
import { mergeIntoResume, type ParsedResume } from "@/lib/resumeParse";

const EMPTY: Resume = { summary: "", education: [], jobs: [], certifications: [], languages: [], docs: {} };
const uid = (p: string) => `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

export default function ResumeBuilder() {
  const { ready, me, updateCandidate } = useStore();
  if (!ready) return null;
  if (!me) return <Card className="text-center">Create your profile first. <Link href="/candidate/onboarding" className="font-semibold underline">Get started</Link></Card>;
  return <Builder c={me} save={(r) => updateCandidate(me.id, { resume: r })} />;
}

function Builder({ c, save }: { c: Candidate; save: (r: Resume) => void }) {
  const r = c.resume ?? EMPTY;
  const [cropFile, setCropFile] = useState<File>();
  const set = (patch: Partial<Resume>) => save({ ...r, ...patch });
  const addDoc = (m: DocMeta, patch: (r: Resume) => Partial<Resume>) => save({ ...r, ...patch(r), docs: { ...r.docs, [m.id]: m } });
  const dropDoc = (id: string, patch: Partial<Resume>) => { const docs = { ...r.docs }; delete docs[id]; save({ ...r, ...patch, docs }); };
  const setEdu = (id: string, p: Partial<Education>) => set({ education: r.education.map((e) => (e.id === id ? { ...e, ...p } : e)) });
  const setJob = (id: string, p: Partial<Job>) => set({ jobs: r.jobs.map((j) => (j.id === id ? { ...j, ...p } : j)) });
  const fill = (p: ParsedResume) => save(mergeIntoResume(r, p, uid));
  // A PDF read during sign-up is filled in the first time the builder opens.
  const [fromSignup, setFromSignup] = useState(false);
  const took = useRef(false);
  useEffect(() => {
    if (took.current) return;
    took.current = true;
    const p = pendingImport.take();
    if (p) { fill(p); setFromSignup(true); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const all = Object.values(r.docs);
  const orig = all.reduce((a, d) => a + d.originalBytes, 0);
  const stored = all.reduce((a, d) => a + d.storedBytes, 0);

  return (
    <div>
      <div className="no-print">
        <PageHeader eyebrow="Resume builder" title="Your resume builds itself"
          sub="Fill in your details once, or upload your old resume PDF and we fill them in for you. Add an ID photo and your certificates and job letters. You get one professional resume link to share with any company." />
      </div>
      <div className="grid gap-8 xl:grid-cols-[1fr_1fr]">
        <div className="no-print space-y-6">
          {fromSignup && <p className="rounded-2xl bg-emerald-50 p-3 text-sm text-emerald-800">✓ We filled this in from the resume PDF you uploaded. Check each section and correct anything we read wrong.</p>}
          <ResumeImport onApply={fill} compact />
          {/* Storage + photo */}
          <Card className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold">Document vault</p>
              <p className="text-xs text-slate-500">{all.length} files · {kb(stored)} stored{orig > stored && ` (from ${kb(orig)}, ${Math.round((1 - stored / orig) * 100)}% saved)`}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-amber-400 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-300">
                📷 {r.photoDocId ? "Change ID photo" : "Add ID photo"}
                <input type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) setCropFile(f); }} />
              </label>
              {r.photoDocId && r.docs[r.photoDocId] && <DocChip m={r.docs[r.photoDocId]} onRemove={() => dropDoc(r.photoDocId!, { photoDocId: undefined })} />}
            </div>
          </Card>

          {cropFile && (
            <PhotoCropper file={cropFile} onCancel={() => setCropFile(undefined)} onDone={async (blob) => {
              const id = `doc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}_photo`;
              try { await putFile(id, blob); } catch (x) { window.alert((x as Error).message); return; }
              const old = r.photoDocId;
              const docs = { ...r.docs };
              if (old) delete docs[old];
              docs[id] = { id, kind: "photo", name: cropFile.name, mime: blob.type, originalBytes: cropFile.size, storedBytes: blob.size, uploadedAt: todayISO(), verified: false };
              save({ ...r, photoDocId: id, docs });
              setCropFile(undefined);
            }} />
          )}

          <Card className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label>Notice period</label>
              <select className="w-full" value={r.noticePeriod ?? ""} onChange={(e) => set({ noticePeriod: e.target.value })}>
                <option value="">Select</option>
                {["Immediate joiner", "15 days", "30 days", "60 days", "90 days"].map((x) => <option key={x}>{x}</option>)}
              </select>
            </div>
            <p className="self-end rounded-2xl bg-slate-50 p-3 text-sm text-slate-600">🔒 Your phone and email are never shown on your shared link. Companies reach you through the platform.</p>
          </Card>

          <Card className="space-y-2">
            <label>Professional summary</label>
            <textarea rows={3} className="w-full" placeholder="e.g. Accountant with 5 years handling GST, TDS and month-end closing for trading and manufacturing SMEs."
              value={r.summary} onChange={(e) => set({ summary: e.target.value })} />
          </Card>

          {/* Experience */}
          <Card className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Work experience</h2>
              <Button variant="secondary" onClick={() => set({ jobs: [...r.jobs, { id: uid("job"), company: "", title: c.role, from: "", to: "", duties: "", docIds: {} }] })}>+ Add job</Button>
            </div>
            {r.jobs.length === 0 && <p className="text-sm text-slate-500">Add each job. Attach your joining and relieving letters so your next employer can verify you in minutes.</p>}
            {r.jobs.map((j) => (
              <div key={j.id} className="space-y-3 rounded-2xl border border-slate-200 p-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <input placeholder="Company" value={j.company} onChange={(e) => setJob(j.id, { company: e.target.value })} />
                  <input placeholder="Job title" value={j.title} onChange={(e) => setJob(j.id, { title: e.target.value })} />
                  <div className="flex flex-col gap-1"><label className="text-xs">Joined</label><input type="month" value={j.from} onChange={(e) => setJob(j.id, { from: e.target.value })} /></div>
                  <div className="flex flex-col gap-1"><label className="text-xs">Relieved (empty = current)</label><input type="month" value={j.to ?? ""} onChange={(e) => setJob(j.id, { to: e.target.value })} /></div>
                </div>
                <PointsInput placeholder="e.g. Filed GSTR-1 and 3B for 40 parties every month" value={j.duties} onChange={(v) => setJob(j.id, { duties: v })} />
                <div className="flex flex-wrap gap-2">
                  {(["joining", "experience", "relieving", "payslip"] as const).map((k) => {
                    const id = j.docIds[k];
                    if (k === "relieving" && !j.to && !id) return null;
                    return id && r.docs[id] ? (
                      <DocChip key={k} m={r.docs[id]} onRemove={() => dropDoc(id, { jobs: r.jobs.map((x) => (x.id === j.id ? { ...x, docIds: { ...x.docIds, [k]: undefined } } : x)) })} />
                    ) : (
                      <DocUpload key={k} kind={k} onUploaded={(m) => addDoc(m, (rr) => ({ jobs: rr.jobs.map((x) => (x.id === j.id ? { ...x, docIds: { ...x.docIds, [k]: m.id } } : x)) }))} />
                    );
                  })}
                </div>
                <button className="text-xs text-rose-600" onClick={() => set({ jobs: r.jobs.filter((x) => x.id !== j.id) })}>Remove job</button>
              </div>
            ))}
          </Card>

          {/* Education */}
          <Card className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Education</h2>
              <Button variant="secondary" onClick={() => set({ education: [...r.education, { id: uid("edu"), degree: "", institute: "", year: "", score: "" }] })}>+ Add degree</Button>
            </div>
            {r.education.length === 0 && <p className="text-sm text-slate-500">Add B.Com, M.Com, CA Inter, Tally certification… and upload a photo or PDF of each certificate.</p>}
            {r.education.map((e) => (
              <div key={e.id} className="space-y-3 rounded-2xl border border-slate-200 p-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <input placeholder="Degree (e.g. B.Com)" value={e.degree} onChange={(x) => setEdu(e.id, { degree: x.target.value })} />
                  <input placeholder="College / university / board" value={e.institute} onChange={(x) => setEdu(e.id, { institute: x.target.value })} />
                  <input placeholder="Year" value={e.year} onChange={(x) => setEdu(e.id, { year: x.target.value })} />
                  <input placeholder="Marks / grade (optional)" value={e.score} onChange={(x) => setEdu(e.id, { score: x.target.value })} />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {e.certDocId && r.docs[e.certDocId] ? (
                    <DocChip m={r.docs[e.certDocId]} onRemove={() => dropDoc(e.certDocId!, { education: r.education.map((x) => (x.id === e.id ? { ...x, certDocId: undefined } : x)) })} />
                  ) : (
                    <DocUpload kind="certificate" onUploaded={(m) => addDoc(m, (rr) => ({ education: rr.education.map((x) => (x.id === e.id ? { ...x, certDocId: m.id } : x)) }))} />
                  )}
                  <button className="text-xs text-rose-600" onClick={() => set({ education: r.education.filter((x) => x.id !== e.id) })}>Remove</button>
                </div>
              </div>
            ))}
          </Card>

          <Card className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label>Certifications (comma separated)</label>
              <input className="w-full" placeholder="Tally Prime, GST Practitioner" value={r.certifications.join(", ")} onChange={(e) => set({ certifications: e.target.value.split(",").map((x) => x.trim()).filter(Boolean) })} />
            </div>
            <div className="space-y-1.5">
              <label>Languages</label>
              <input className="w-full" placeholder="Hindi, English" value={r.languages.join(", ")} onChange={(e) => set({ languages: e.target.value.split(",").map((x) => x.trim()).filter(Boolean) })} />
            </div>
          </Card>
          <p className="text-xs text-slate-500">Saved automatically. Demo note: files are stored in this browser. The live version will store them securely on our servers.</p>
        </div>

        <div className="space-y-3 xl:sticky xl:top-24 xl:self-start">
          <SharePanel c={c} />
          <p className="pt-2 text-sm font-semibold text-slate-500">Live preview of your link</p>
          <ResumeView c={c} mode="public" />
        </div>
      </div>
    </div>
  );
}
