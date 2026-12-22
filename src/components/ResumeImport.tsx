"use client";
import { useRef, useState } from "react";
import type { ParsedResume } from "@/lib/resumeParse";
import { Button, cx } from "./ui";

const PENDING_KEY = "cc_pending_resume";
/** Keeps what was read from a PDF during sign-up, so the resume builder can fill it in after the profile exists. */
export const pendingImport = {
  save: (p: ParsedResume) => { try { sessionStorage.setItem(PENDING_KEY, JSON.stringify(p)); } catch {} },
  take: (): ParsedResume | undefined => { try { const v = sessionStorage.getItem(PENDING_KEY); sessionStorage.removeItem(PENDING_KEY); return v ? JSON.parse(v) : undefined; } catch { return undefined; } },
  peek: (): ParsedResume | undefined => { try { const v = sessionStorage.getItem(PENDING_KEY); return v ? JSON.parse(v) : undefined; } catch { return undefined; } },
  clear: () => { try { sessionStorage.removeItem(PENDING_KEY); } catch {} },
};

/** Sends a resume PDF to be read (it is not stored) and returns what was found. Throws a friendly message. */
export async function readResumePdf(f: File): Promise<ParsedResume> {
  if (f.type !== "application/pdf" && !/\.pdf$/i.test(f.name)) throw new Error("Please choose a PDF file. If your resume is in Word, save it as PDF first.");
  const fd = new FormData();
  fd.append("file", f);
  const res = await fetch("/api/resume/parse", { method: "POST", body: fd }).catch(() => undefined);
  const out = (await res?.json().catch(() => ({}))) as { ok?: boolean; parsed?: ParsedResume; error?: string } | undefined;
  if (!out?.ok || !out.parsed) throw new Error(out?.error ?? "Something went wrong. Please try again.");
  const p = out.parsed;
  if (!p.jobs.length && !p.education.length && !p.summary && !p.fullName) throw new Error("We could not find resume details in this PDF. Please fill them in by hand.");
  return p;
}

/** "Upload your old resume PDF" box. Sends the PDF to be read (it is not stored) and shows what was found. */
export function ResumeImport({ onApply, applyLabel = "Fill my resume", compact }: { onApply: (p: ParsedResume) => void; applyLabel?: string; compact?: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [found, setFound] = useState<ParsedResume>();
  const [done, setDone] = useState(false);

  const read = async (f: File) => {
    setErr(""); setFound(undefined); setDone(false);
    setBusy(true);
    try { setFound(await readResumePdf(f)); }
    catch (x) { setErr((x as Error).message); }
    finally { setBusy(false); }
  };

  return (
    <div className={cx("rounded-3xl border-2 border-dashed border-amber-300 bg-amber-50/60", compact ? "p-4" : "p-5")}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold">📄 Have a resume PDF already?</p>
          <p className="text-sm text-slate-600">Upload it and we fill in the form for you. You check and edit everything before it shows on your link.</p>
        </div>
        <button type="button" disabled={busy} onClick={() => ref.current?.click()}
          className="inline-flex shrink-0 items-center gap-1.5 press rounded-full bg-amber-400 [--press:#b45309] px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-300 disabled:opacity-60">
          {busy ? "Reading your resume…" : found ? "Upload another PDF" : "⬆ Upload resume PDF"}
        </button>
        <input ref={ref} type="file" accept="application/pdf,.pdf" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void read(f); }} />
      </div>
      {err && <p className="mt-3 text-sm text-rose-600">{err}</p>}
      {done && <p className="mt-3 text-sm font-semibold text-emerald-700">✓ Filled in. Check each section below and correct anything we read wrong.</p>}
      {found && !done && (
        <div className="mt-4 space-y-3 rounded-2xl bg-white p-4 text-sm ring-1 ring-slate-200">
          <p className="font-semibold">Here is what we found</p>
          <ul className="space-y-1 text-slate-700">
            {found.fullName && <li>👤 {found.fullName}{found.city && `, ${found.city}`}</li>}
            {found.experienceYears !== undefined && <li>⏳ About {found.experienceYears} years of experience</li>}
            <li>💼 {found.jobs.length ? `${found.jobs.length} job${found.jobs.length > 1 ? "s" : ""}: ${found.jobs.map((j) => j.company || j.title).filter(Boolean).slice(0, 3).join(", ")}` : "No jobs found"}</li>
            <li>🎓 {found.education.length ? `${found.education.length} degree${found.education.length > 1 ? "s" : ""}: ${found.education.map((e) => e.degree).slice(0, 4).join(", ")}` : "No education found"}</li>
            {found.skills.length > 0 && <li>🛠 {found.skills.join(", ")}</li>}
            {found.summary && <li>📝 Summary</li>}
            {found.certifications.length > 0 && <li>📜 {found.certifications.length} certification{found.certifications.length > 1 ? "s" : ""}</li>}
            {found.languages.length > 0 && <li>🗣 {found.languages.join(", ")}</li>}
          </ul>
          <p className="text-xs text-slate-500">We only add to empty fields, nothing you already wrote is replaced. Your PDF is not saved, and it is never shown to companies.</p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => { onApply(found); setDone(true); }}>{applyLabel}</Button>
            <Button variant="secondary" onClick={() => setFound(undefined)}>Cancel</Button>
          </div>
        </div>
      )}
    </div>
  );
}
