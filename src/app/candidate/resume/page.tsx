"use client";
import { PointsInput } from "@/components/PointsInput";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { putFile } from "@/lib/files";
import { inr, todayISO } from "@/lib/format";
import type { Candidate, DocMeta, Education, Job, Resume } from "@/lib/types";
import { kb } from "@/lib/files";
import { Button, Card, PageHeader } from "@/components/ui";
import { DocChip, DocUpload } from "@/components/Docs";
import { ResumeView } from "@/components/ResumeView";
import { PhotoCropper } from "@/components/PhotoCropper";
import { SharePanel } from "@/components/SharePanel";
import { ResumeImport, pendingImport } from "@/components/ResumeImport";
import { mergeIntoResume, type ParsedResume } from "@/lib/resumeParse";
import { DutyPicker } from "@/components/DutyPicker";
import { isFinanceRole, skillsForRole } from "@/lib/roles";
import { buildSummary, joinSummary, resumeStrength, splitSummary, strengthLabel } from "@/lib/resumeStrength";
import { cx } from "@/components/ui";

const STEPS = [
  { title: "Photo & basics", short: "Basics" },
  { title: "Companies you worked at", short: "Work" },
  { title: "Education & courses", short: "Education" },
  { title: "Professional summary", short: "Summary" },
  { title: "Preview & share", short: "Share" },
];

const EMPTY: Resume = { summary: "", education: [], jobs: [], certifications: [], languages: [], docs: {} };
const uid = (p: string) => `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

export default function ResumeBuilder() {
  const { ready, me, updateCandidate } = useStore();
  if (!ready) return null;
  if (!me) return <Card className="text-center">Create your profile first. <Link href="/candidate/onboarding" className="font-semibold underline">Get started</Link></Card>;
  return <Builder c={me} save={(r) => updateCandidate(me.id, { resume: { ...r, updatedAt: todayISO() } })} update={(p) => updateCandidate(me.id, p)} />;
}

function Builder({ c, save, update }: { c: Candidate; save: (r: Resume) => void; update: (p: Partial<Candidate>) => void }) {
  const r = c.resume ?? EMPTY;
  const [cropFile, setCropFile] = useState<File>();
  const set = (patch: Partial<Resume>) => save({ ...r, ...patch });
  const addDoc = (m: DocMeta, patch: (r: Resume) => Partial<Resume>) => save({ ...r, ...patch(r), docs: { ...r.docs, [m.id]: m } });
  const dropDoc = (id: string, patch: Partial<Resume>) => { const docs = { ...r.docs }; delete docs[id]; save({ ...r, ...patch, docs }); };
  const setEdu = (id: string, p: Partial<Education>) => set({ education: r.education.map((e) => (e.id === id ? { ...e, ...p } : e)) });
  const setJob = (id: string, p: Partial<Job>) => set({ jobs: r.jobs.map((j) => (j.id === id ? { ...j, ...p } : j)) });
  // After a PDF is read, all its work points go into the one professional summary.
  const fill = (p: ParsedResume) => {
    const m = mergeIntoResume(r, p, uid);
    const auto = splitSummary(buildSummary(c, m));
    const intro = splitSummary(m.summary).intro.trim() || auto.intro;
    save({ ...m, summary: joinSummary(intro, auto.points) });
  };
  // A PDF read during sign-up is filled in the first time the builder opens.
  const [fromSignup, setFromSignup] = useState(false);
  const took = useRef(false);
  useEffect(() => {
    if (took.current) return;
    took.current = true;
    const p = pendingImport.take();
    // Like iimjobs: after an upload at sign-up the resume is done, so open the finished preview.
    if (p) { fill(p); setFromSignup(true); setStep(STEPS.length - 1); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // A resume that is already prepared opens on its preview, with edit buttons for each part.
  const [step, setStep] = useState(() => (r.jobs.length > 0 || r.summary.trim() || r.education.length > 0 ? STEPS.length - 1 : 0));
  const go = (n: number) => { setStep(Math.max(0, Math.min(STEPS.length - 1, n))); window.scrollTo({ top: 0, behavior: "smooth" }); };
  // Opening the summary step with nothing written fills it in from the details already given.
  useEffect(() => {
    if (step === 3 && !r.summary.trim() && (r.jobs.length > 0 || r.education.length > 0 || c.experienceYears > 0)) set({ summary: buildSummary(c, r) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);
  const sum = splitSummary(r.summary);
  const [undoSummary, setUndoSummary] = useState<string>();
  const strength = resumeStrength(c, r);
  const nextTodo = strength.items.find((i) => !i.done);
  const all = Object.values(r.docs);
  const orig = all.reduce((a, d) => a + d.originalBytes, 0);
  const stored = all.reduce((a, d) => a + d.storedBytes, 0);

  return (
    <div className="pb-24 xl:pb-0">
      <div className="no-print">
        <PageHeader eyebrow="Resume builder" title="Your resume builds itself"
          sub="Five short steps. Tap ready-made work points instead of typing, add an ID photo and your letters, and share one professional resume link with any company." />
      </div>

      {/* Steps + strength */}
      <div className="no-print mb-6 space-y-3">
        <ol className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
          {STEPS.map((s, i) => (
            <li key={s.title} className="shrink-0">
              <button type="button" onClick={() => go(i)} aria-current={i === step ? "step" : undefined}
                className={cx("flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold ring-1",
                  i === step ? "bg-slate-900 text-white ring-slate-900" : "bg-white text-slate-600 ring-slate-200")}>
                <span className={cx("flex h-5 w-5 items-center justify-center rounded-full text-xs", i === step ? "bg-amber-400 text-slate-950" : i < step ? "bg-emerald-100 text-emerald-700" : "bg-slate-100")}>{i < step ? "✓" : i + 1}</span>
                <span className="sm:hidden">{s.short}</span><span className="hidden sm:inline">{s.title}</span>
              </button>
            </li>
          ))}
        </ol>
        <Card className="!p-4">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-sm font-semibold">Resume strength: <span className="text-amber-700">{strength.score}%</span> · {strengthLabel(strength.score)}</p>
            <p className="text-xs text-slate-500">{strength.items.filter((i) => i.done).length}/{strength.items.length} done</p>
          </div>
          <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-100">
            <div className={cx("h-full rounded-full transition-all", strength.score >= 70 ? "bg-emerald-500" : "bg-amber-400")} style={{ width: `${strength.score}%` }} />
          </div>
          {nextTodo ? (
            <button type="button" onClick={() => go(nextTodo.step)} className="mt-2 text-left text-sm text-slate-700">
              Next: <span className="font-semibold text-amber-800 underline">{nextTodo.label}</span> →
            </button>
          ) : <p className="mt-2 text-sm font-semibold text-emerald-700">✓ Your resume is complete. Share your link!</p>}
        </Card>
      </div>

      <div className="grid gap-8 xl:grid-cols-[1fr_1fr]">
        <div className="no-print min-w-0 space-y-6">
          <h2 className="text-xl font-bold">Step {step + 1} of {STEPS.length}: {STEPS[step].title}</h2>

          {step === 0 && <>
            {fromSignup && <p className="rounded-2xl bg-emerald-50 p-3 text-sm text-emerald-800">✓ We filled this in from the resume PDF you uploaded. Check each step and correct anything we read wrong.</p>}
            <Card className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold">Passport-style ID photo</p>
                <p className="text-xs text-slate-500">A clear face photo on a plain background. Companies trust a resume with a photo.</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 press rounded-full bg-amber-400 [--press:#b45309] px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-300">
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

            <Card className="space-y-3">
              <label>Headline (one line under your name)</label>
              <input className="w-full" maxLength={120} placeholder={`e.g. ${c.role || "Sales Executive"} | ${skillsForRole(c.role).slice(0, 3).join(" | ")}`}
                value={r.headline ?? ""} onChange={(e) => set({ headline: e.target.value })} />
              <p className="text-xs text-slate-500">Your role and 3 to 4 strengths, separated by |. Companies read this first.</p>
              <label className="flex items-center gap-2 text-sm font-normal">
                <input type="checkbox" checked={!!r.openToRelocate} onChange={(e) => set({ openToRelocate: e.target.checked })} />
                I am open to relocating to another city
              </label>
            </Card>

            <Card className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label>Notice period</label>
                <select className="w-full" value={r.noticePeriod ?? ""} onChange={(e) => set({ noticePeriod: e.target.value })}>
                  <option value="">Select</option>
                  {["Immediate joiner", "15 days", "30 days", "60 days", "90 days"].map((x) => <option key={x}>{x}</option>)}
                </select>
              </div>
              <div className="space-y-1.5">
                <label>Expected in-hand salary (₹ / month)</label>
                <input className="w-full" type="number" inputMode="numeric" step={1000} min={0} placeholder="e.g. 40000"
                  value={c.expectedSalary || ""} onChange={(e) => update({ expectedSalary: Math.max(0, Number(e.target.value) || 0) })} />
                <p className="text-xs text-slate-500">{c.expectedSalary > 0 ? `${inr(c.expectedSalary)} a month in hand, shown on your resume.` : "The take-home amount you want each month."}</p>
              </div>
              <p className="self-end rounded-2xl bg-slate-50 p-3 text-sm text-slate-600 sm:col-span-2">🔒 Your phone and email are never shown on your shared link. Companies reach you through the platform.</p>
            </Card>

            <ResumeImport onApply={fill} compact />
          </>}

          {step === 1 && <>
            {r.jobs.length === 0 && (
              <Card className="text-sm text-slate-600">
                {c.experienceYears === 0 ? "Fresher? You can skip this step, or add an internship or articleship." : "Add each company, newest first: just the name, your position and the dates. Your work goes in one professional summary in step 4."}
              </Card>
            )}
            {r.jobs.map((j, n) => (
              <Card key={j.id} className="space-y-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Company {n + 1}</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input placeholder="Company name" value={j.company} onChange={(e) => setJob(j.id, { company: e.target.value })} />
                  <input placeholder="Position (e.g. Sales Manager)" value={j.title} onChange={(e) => setJob(j.id, { title: e.target.value })} />
                  <div className="flex flex-col gap-1"><label className="text-xs">Joined</label><input type="month" value={j.from} onChange={(e) => setJob(j.id, { from: e.target.value })} /></div>
                  <div className="flex flex-col gap-1"><label className="text-xs">Relieved (empty = current)</label><input type="month" value={j.to ?? ""} onChange={(e) => setJob(j.id, { to: e.target.value })} /></div>
                </div>
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-500">Job letters (help the next company verify you in minutes)</p>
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
                </div>
                <button className="text-xs text-rose-600" onClick={() => set({ jobs: r.jobs.filter((x) => x.id !== j.id) })}>Remove company</button>
              </Card>
            ))}
            <Button variant="secondary" className="w-full sm:w-auto" onClick={() => set({ jobs: [...r.jobs, { id: uid("job"), company: "", title: c.role, from: "", to: "", duties: "", docIds: {} }] })}>+ Add {r.jobs.length ? "another" : "a"} company</Button>
          </>}

          {step === 2 && <>
            {r.education.length === 0 && <Card className="text-sm text-slate-600">Add B.Com, M.Com, CA Inter and so on, and upload a photo or PDF of each certificate.</Card>}
            {r.education.map((e) => (
              <Card key={e.id} className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <input placeholder="Degree (e.g. B.Com)" value={e.degree} onChange={(x) => setEdu(e.id, { degree: x.target.value })} />
                  <input placeholder="College / university / board" value={e.institute} onChange={(x) => setEdu(e.id, { institute: x.target.value })} />
                  <input placeholder="Year" inputMode="numeric" value={e.year} onChange={(x) => setEdu(e.id, { year: x.target.value })} />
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
              </Card>
            ))}
            <Button variant="secondary" className="w-full sm:w-auto" onClick={() => set({ education: [...r.education, { id: uid("edu"), degree: "", institute: "", year: "", score: "" }] })}>+ Add {r.education.length ? "another" : "a"} degree</Button>
            <Card className="space-y-3">
              <label>Key skills & software</label>
              <p className="text-xs text-slate-500">Courses, certificates and tools that companies search for.</p>
              <ChipList value={r.competencies ?? []} onChange={(v) => set({ competencies: v })} placeholder="Type a skill and press Enter"
                suggestions={isFinanceRole(c.role) ? ["Advanced Excel", "MIS reporting", "Budgeting & forecasting", "FP&A", "Costing", "Ind AS", "Internal audit", "IFC & SOPs", "Treasury", "SAP", "MS Dynamics 365", "Zoho Books", "Income tax", "Payroll"]
                  : [...skillsForRole(c.role), "MS Office", "Advanced Excel", "English communication", "Team handling"]} />
            </Card>
            <Card className="space-y-3">
              <label>Courses & certifications</label>
              <ChipList value={r.certifications} onChange={(v) => set({ certifications: v })} placeholder="Type a course and press Enter"
                suggestions={isFinanceRole(c.role) ? ["Tally Prime", "GST Practitioner", "Advanced Excel", "Busy Accounting", "SAP FICO", "Zoho Books", "CA Inter", "CMA Inter", "Income Tax Return filing"]
                  : ["Advanced Excel", "MS Office", "Digital Marketing", "Google Analytics", "Spoken English", "Python", "Full Stack Development", "Six Sigma", "ITI", "Diploma"]} />
            </Card>
          </>}

          {step === 3 && <>
            <Card className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-base font-bold">Professional summary</p>
                  <p className="text-xs text-slate-500">All your work in one place. We wrote it from your details, change anything you like.</p>
                </div>
                <div className="flex items-center gap-3">
                  {undoSummary !== undefined && <button type="button" className="text-xs font-semibold text-slate-500 underline" onClick={() => { set({ summary: undoSummary }); setUndoSummary(undefined); }}>Undo</button>}
                  <button type="button" className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900 ring-1 ring-amber-300 hover:bg-amber-200"
                    onClick={() => { setUndoSummary(r.summary); set({ summary: buildSummary(c, { ...r, summary: "" }) }); }}>✨ Write it again from my details</button>
                </div>
              </div>
              <div className="space-y-1.5">
                <label>About you (2 to 3 lines)</label>
                <textarea rows={7} className="w-full" placeholder="e.g. Sales executive with 5 years of B2B field sales, meeting monthly targets across Delhi NCR."
                  value={sum.intro} onChange={(e) => { setUndoSummary(undefined); set({ summary: joinSummary(e.target.value.replace(/\r?\n/g, " "), sum.points) }); }} />
              </div>
              <div className="space-y-2">
                <label>Work performed (shown under its own heading)</label>
                <PointsInput placeholder="e.g. Handled 40 client accounts every month" value={sum.points.join("\n")}
                  onChange={(v) => { setUndoSummary(undefined); set({ summary: joinSummary(sum.intro, v.split("\n")) }); }} />
              </div>
              {isFinanceRole(c.role || r.jobs.find((j) => !j.to)?.title || "") && <DutyPicker title={r.jobs.find((j) => !j.to)?.title || c.role} value={sum.points.join("\n")}
                onChange={(v) => { setUndoSummary(undefined); set({ summary: joinSummary(sum.intro, v.split("\n")) }); }} />}
            </Card>
            <Card className="space-y-3">
              <label>Languages you speak</label>
              <ChipList value={r.languages} onChange={(v) => set({ languages: v })} placeholder="Type a language and press Enter"
                suggestions={["Hindi", "English", "Punjabi", "Marathi", "Gujarati", "Bengali", "Tamil", "Telugu", "Kannada", "Malayalam", "Urdu"]} />
            </Card>
          </>}

          {step === 4 && <>
            <Card className="space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-base font-bold">✓ Your resume is ready</p>
                {r.updatedAt && <p className="text-xs text-slate-500">Last updated {new Date(r.updatedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</p>}
              </div>
              <p className="text-sm text-slate-600">Changed job, got a new course or a raise? Edit any part below. Your share link updates by itself, so companies always see the latest.</p>
              <div className="grid grid-cols-2 gap-2">
                {STEPS.slice(0, -1).map((s, i) => (
                  <button key={s.title} type="button" onClick={() => go(i)}
                    className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2.5 text-left text-sm font-semibold text-slate-800 ring-1 ring-slate-200 hover:ring-amber-400">
                    ✏️ <span>Edit {s.short.toLowerCase()}</span>
                  </button>
                ))}
              </div>
            </Card>
            {strength.items.some((i) => !i.done) && (
              <Card className="space-y-2">
                <p className="text-sm font-semibold">Make it stronger</p>
                <ul className="space-y-1.5">
                  {strength.items.filter((i) => !i.done).map((i) => (
                    <li key={i.id}><button type="button" onClick={() => go(i.step)} className="text-left text-sm text-amber-800 underline">○ {i.label}</button></li>
                  ))}
                </ul>
              </Card>
            )}
            <SharePanel c={c} />
            <div className="xl:hidden">
              <p className="pb-2 text-sm font-semibold text-slate-500">This is what companies see</p>
              <ResumeView c={c} mode="public" />
            </div>
            <p className="text-xs text-slate-500">
              Document vault: {all.length} files · {kb(stored)} stored{orig > stored && ` (from ${kb(orig)}, ${Math.round((1 - stored / orig) * 100)}% saved)`}.
              Demo note: files are stored in this browser. The live version stores them securely on our servers.
            </p>
          </>}

          {/* Back / next: sticky at the bottom of a phone screen */}
          <div className="fixed inset-x-0 bottom-[calc(3.5rem+1px+env(safe-area-inset-bottom))] md:bottom-0 z-30 max-xl:!m-0 flex gap-3 border-t border-slate-200 bg-white/95 p-3 backdrop-blur xl:static xl:border-0 xl:bg-transparent xl:p-0">
            <Button variant="secondary" className="flex-1 xl:flex-none" disabled={step === 0} onClick={() => go(step - 1)}>← Back</Button>
            {step < STEPS.length - 1
              ? <Button className="flex-1 xl:flex-none" onClick={() => go(step + 1)}>Next: {STEPS[step + 1].short} →</Button>
              : <Button variant="gold" className="flex-1 xl:flex-none" onClick={() => go(0)}>✏️ Edit resume</Button>}
          </div>
          <p className="text-xs text-slate-500">Saved automatically as you type.</p>
        </div>

        <div className="hidden space-y-3 xl:sticky xl:top-24 xl:block xl:self-start">
          {step < STEPS.length - 1 && <SharePanel c={c} />}
          <p className="pt-2 text-sm font-semibold text-slate-500">Live preview of your link</p>
          <ResumeView c={c} mode="public" />
        </div>
      </div>
    </div>
  );
}

/** A list of short items (courses, languages) as removable chips, with tap-to-add suggestions. */
function ChipList({ value, onChange, placeholder, suggestions }: { value: string[]; onChange: (v: string[]) => void; placeholder: string; suggestions: string[] }) {
  const [text, setText] = useState("");
  const has = (x: string) => value.some((v) => v.toLowerCase() === x.toLowerCase());
  const add = (x: string) => { const t = x.trim(); if (t && !has(t)) onChange([...value, t]); setText(""); };
  return (
    <div className="space-y-3">
      {value.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {value.map((v) => (
            <span key={v} className="inline-flex items-center gap-1 rounded-full bg-slate-900 py-1 pl-3 pr-1 text-sm text-white">
              {v}<button type="button" aria-label={`Remove ${v}`} onClick={() => onChange(value.filter((x) => x !== v))} className="rounded-full px-1.5 text-slate-300 hover:text-white">×</button>
            </span>
          ))}
        </div>
      )}
      <div className="flex gap-2">
        <input className="min-w-0 flex-1" placeholder={placeholder} value={text} onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); add(text); } }} />
        <Button variant="secondary" type="button" onClick={() => add(text)} disabled={!text.trim()}>Add</Button>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {suggestions.filter((s) => !has(s)).map((s) => (
          <button key={s} type="button" onClick={() => add(s)} className="rounded-full bg-white px-2.5 py-1 text-xs font-medium text-slate-600 ring-1 ring-slate-200 hover:ring-amber-400">+ {s}</button>
        ))}
      </div>
    </div>
  );
}
