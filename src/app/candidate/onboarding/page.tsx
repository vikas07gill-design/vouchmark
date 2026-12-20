"use client";
import { useEffect, useRef, useState } from "react";
import { RoleOptions } from "@/components/RoleOptions";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import type { Skill } from "@/lib/types";
import { Button, Card, Lock, PageHeader, cx } from "@/components/ui";
import { SlotPicker } from "@/components/SlotPicker";
import { pendingImport, readResumePdf } from "@/components/ResumeImport";
import type { ParsedResume } from "@/lib/resumeParse";
import { ROLES, skillsForRole } from "@/lib/roles";


export default function Onboarding() {
  const router = useRouter();
  const { createCandidate, me, db } = useStore();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [id, setId] = useState<string>("");
  const [sub, setSub] = useState(0);
  const [busy, setBusy] = useState(false);
  const [upErr, setUpErr] = useState("");
  const [filled, setFilled] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [f, setF] = useState({
    fullName: "", phone: "", email: "", currentEmployer: "", resumeFile: "",
    role: "", city: "", experienceYears: 3, expectedSalary: 40000, skills: [] as Skill[],
  });
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF({ ...f, [k]: v });
  const { ready } = useStore();
  const forMe = db.session?.role !== "company";
  const verified = db.pendingPhone && forMe ? db.pendingPhone : "";
  const vEmail = db.pendingEmail && forMe ? db.pendingEmail : "";
  useEffect(() => {
    if (verified) setF((x) => ({ ...x, phone: `+91 ${verified}` }));
    if (vEmail) setF((x) => ({ ...x, email: vEmail }));
  }, [verified, vEmail]);
  // A profile needs a verified email or mobile (one-time code login; sample-data mode excepted).
  useEffect(() => {
    if (ready && !me && !verified && !vEmail && !db.demoMode && step === 1) router.replace("/login?next=/candidate/onboarding");
  }, [ready, me, verified, vEmail, db.demoMode, step, router]);
  const subOk = [true, !!(f.fullName && /^[+\d\s-]{10,}$/.test(f.phone) && /\S+@\S+\.\S+/.test(f.email) && f.city), !!f.role, true];
  const fillFrom = (p: ParsedResume) => {
    setF((x) => ({
      ...x,
      fullName: x.fullName || p.fullName,
      phone: verified || x.phone ? x.phone : p.phone,
      email: vEmail || x.email ? x.email : p.email,
      city: x.city || p.city,
      role: p.role && ROLES.includes(p.role) ? p.role : x.role,
      currentEmployer: x.currentEmployer || p.jobs.find((j) => !j.to || /present|current|till|now/i.test(j.to))?.company || "",
      experienceYears: p.experienceYears ?? x.experienceYears,
      skills: [...new Set([...x.skills, ...p.skills])],
    }));
    pendingImport.save(p); // jobs, education etc. go into the resume once the profile exists
  };
  const upload = async (file: File) => {
    setUpErr(""); setBusy(true);
    try { fillFrom(await readResumePdf(file)); setFilled(true); setSub(1); }
    catch (x) { setUpErr((x as Error).message); }
    finally { setBusy(false); }
  };
  const valid = f.fullName && /^[+\d\s-]{10,}$/.test(f.phone) && /\S+@\S+\.\S+/.test(f.email) && f.role && f.city && f.skills.length > 0;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader eyebrow="For job seekers" title="Create your free profile"
        sub="4 short steps. Upload your resume and we fill most of it for you." />
      <ol className={cx("mb-6 flex gap-2 text-sm", step === 1 && "hidden")}>
        {["Your details", "Book interview", "Done"].map((s, i) => (
          <li key={s} className={cx("flex-1 rounded-lg px-3 py-2 font-medium", step === i + 1 ? "bg-slate-900 text-white" : step > i + 1 ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-500")}>
            {i + 1}. {s}
          </li>
        ))}
      </ol>

      {step === 1 && (
        <div className="space-y-4 pb-28">
          {me && (
            <p className="rounded-2xl bg-amber-50 p-3 text-sm text-amber-800">
              You already have a profile on this device. <button className="font-semibold underline" onClick={() => router.push("/candidate/dashboard")}>Go to your dashboard</button>
            </p>
          )}
          {/* Progress, like iimjobs: one short screen at a time. */}
          <div>
            <div className="mb-1 flex justify-between text-xs font-semibold text-slate-500"><span>Step {sub + 1} of {SUBS.length}: {SUBS[sub]}</span><span>{Math.round(((sub + 1) / SUBS.length) * 100)}%</span></div>
            <div className="h-2 rounded-full bg-slate-200"><div className="h-2 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 transition-all" style={{ width: `${((sub + 1) / SUBS.length) * 100}%` }} /></div>
          </div>
          {filled && sub > 0 && <p className="rounded-2xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-800">✓ Filled from your resume. Just check and tap Continue.</p>}

          {sub === 0 && (
            <Card className="space-y-4 text-center">
              <p className="text-5xl">📄</p>
              <h2 className="text-xl font-bold">Upload your resume</h2>
              <p className="text-sm text-slate-600">We read it and fill everything for you: name, city, jobs, education and skills. Takes 10 seconds. Your file is not saved or shown to companies.</p>
              <button type="button" disabled={busy} onClick={() => fileRef.current?.click()}
                className="press mx-auto flex min-h-14 w-full max-w-sm items-center justify-center gap-2 rounded-full bg-gradient-to-b from-amber-300 to-orange-500 px-6 text-base font-bold text-slate-950 [--press:#b45309] disabled:opacity-60">
                {busy ? "Reading your resume…" : "⬆ Upload resume (PDF)"}
              </button>
              <input ref={fileRef} type="file" accept="application/pdf,.pdf" hidden onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; if (file) void upload(file); }} />
              {upErr && <p className="text-sm text-rose-600">{upErr}</p>}
              <button type="button" onClick={() => setSub(1)} className="text-sm font-semibold text-slate-600 underline">I don&apos;t have a resume, fill by hand</button>
            </Card>
          )}

          {sub === 1 && (
            <Card className="space-y-4">
              <h2 className="text-lg font-bold">About you</h2>
              <Field label="Full name"><input value={f.fullName} onChange={(e) => set("fullName", e.target.value)} autoComplete="name" /></Field>
              <Field label="Mobile"><input inputMode="tel" placeholder="+91 98xxx xxxxx" value={f.phone} readOnly={!!verified} onChange={(e) => set("phone", e.target.value)} autoComplete="tel" />{verified && <span className="text-xs text-emerald-700">✓ Verified</span>}</Field>
              <Field label="Email"><input type="email" value={f.email} readOnly={!!vEmail} onChange={(e) => set("email", e.target.value)} autoComplete="email" />{vEmail && <span className="text-xs text-emerald-700">✓ Verified</span>}</Field>
              <Field label="Current city">
                <input value={f.city} onChange={(e) => set("city", e.target.value)} placeholder="Type your city" />
                <Chips options={TOP_CITIES} on={(c) => f.city === c} pick={(c) => set("city", c)} />
              </Field>
              <p className="flex items-center gap-1.5 text-xs text-slate-500"><Lock /> Name, mobile and email stay private. Companies see them only after you agree.</p>
            </Card>
          )}

          {sub === 2 && (
            <Card className="space-y-4">
              <h2 className="text-lg font-bold">Your work</h2>
              <Field label="Your role"><select value={f.role} onChange={(e) => set("role", e.target.value)}><option value="" disabled>Pick your role</option><RoleOptions current={f.role} /></select></Field>
              <Field label="Total experience">
                <Chips options={EXP.map((x) => x.label)} on={(l) => EXP.find((x) => x.label === l)?.years === f.experienceYears} pick={(l) => set("experienceYears", EXP.find((x) => x.label === l)!.years)} />
                <span className="text-xs text-slate-500">Or type exact years: <input type="number" min={0} max={40} value={f.experienceYears} onChange={(e) => set("experienceYears", Number(e.target.value))} className="ml-1 w-20 !py-1" /></span>
              </Field>
              <Field label="Current company (optional)"><input value={f.currentEmployer} onChange={(e) => set("currentEmployer", e.target.value)} placeholder="Leave empty if not working now" /></Field>
              <Field label="Expected in-hand salary (₹ / month)">
                <input type="number" inputMode="numeric" step={1000} min={0} value={f.expectedSalary} onChange={(e) => set("expectedSalary", Number(e.target.value))} />
                <Chips options={PAY.map((n) => `₹${(n / 1000).toFixed(0)}k`)} on={(l) => `₹${(f.expectedSalary / 1000).toFixed(0)}k` === l} pick={(l) => set("expectedSalary", Number(l.replace(/\D/g, "")) * 1000)} />
              </Field>
            </Card>
          )}

          {sub === 3 && (
            <Card className="space-y-4">
              <h2 className="text-lg font-bold">Your skills</h2>
              <p className="-mt-2 text-sm text-slate-500">Tap all you can do. Jobs are matched on these.</p>
              <div className="flex flex-wrap gap-2">
                {[...new Set([...skillsForRole(f.role), ...f.skills])].map((s) => (
                  <button type="button" key={s} onClick={() => set("skills", f.skills.includes(s) ? f.skills.filter((x) => x !== s) : [...f.skills, s])}
                    className={cx("min-h-11 rounded-full px-4 text-sm font-semibold ring-1", f.skills.includes(s) ? "bg-slate-900 text-white ring-slate-900" : "bg-white ring-slate-300")}>
                    {f.skills.includes(s) ? "✓ " : ""}{s}
                  </button>
                ))}
              </div>
              <p className="text-xs text-slate-500">You&apos;ll be listed as <b>Untested</b> until your interview.</p>
            </Card>
          )}

          {/* Back / Continue stay at the bottom of the screen. */}
          {sub > 0 && (
            <div className="fixed inset-x-0 bottom-0 z-30 flex gap-3 border-t border-slate-200 bg-white/95 p-3 pb-[calc(.75rem+env(safe-area-inset-bottom))] backdrop-blur md:static md:border-0 md:bg-transparent md:p-0">
              <Button variant="secondary" className="min-h-12 flex-1" onClick={() => setSub(sub - 1)}>← Back</Button>
              {sub < 3 ? (
                <Button className="min-h-12 flex-[1.6]" disabled={!subOk[sub]} onClick={() => setSub(sub + 1)}>Continue</Button>
              ) : (
                <Button variant="gold" className="min-h-12 flex-[1.6]" disabled={!valid} onClick={() => {
                  const { fullName, phone, email, currentEmployer, resumeFile, ...pub } = f;
                  const nid = createCandidate({ ...pub, contact: { fullName, phone, email, currentEmployer, resumeFile } });
                  if (!nid) return;
                  setId(nid);
                  setStep(2);
                }}>Create my profile</Button>
              )}
            </div>
          )}
        </div>
      )}

      {step === 2 && (
        <Card className="space-y-4">
          <h2 className="text-lg font-semibold">Book your live observation interview</h2>
          <SlotPicker candidateId={id} onBooked={() => setStep(3)} />
          <button className="text-sm text-slate-500 underline" onClick={() => setStep(3)}>Skip for now, stay listed as Untested</button>
        </Card>
      )}

      {step === 3 && (
        <Card className="space-y-3 text-center">
          <p className="text-4xl">✓</p>
          <h2 className="text-xl font-semibold">Your profile is live and your resume is ready</h2>
          <p className="text-slate-600">Employers can now see your anonymous preview. Your name and contact stay private.</p>
          <p className="text-sm text-slate-600">{pendingImport.peek() ? "Next: check your resume. We have filled in your jobs and education from your PDF." : "Next: build your resume. Fill in education and jobs (or upload your old resume PDF) and attach certificates."}</p>
          <div className="flex justify-center gap-2">
            <Button onClick={() => router.push("/candidate/resume")}>See my resume</Button>
            <Button variant="secondary" onClick={() => router.push("/candidate/dashboard")}>Open dashboard</Button>
          </div>
        </Card>
      )}
    </div>
  );
}

const SUBS = ["Resume", "About you", "Your work", "Skills"];
const TOP_CITIES = ["Delhi", "Gurugram", "Noida", "Mumbai", "Pune", "Bengaluru", "Hyderabad", "Chennai", "Kolkata", "Ahmedabad", "Jaipur", "Chandigarh"];
const EXP = [{ label: "Fresher", years: 0 }, { label: "1 yr", years: 1 }, { label: "2 yrs", years: 2 }, { label: "3 yrs", years: 3 }, { label: "5 yrs", years: 5 }, { label: "8 yrs", years: 8 }, { label: "10+ yrs", years: 10 }, { label: "15+ yrs", years: 15 }];
const PAY = [15000, 20000, 25000, 30000, 40000, 50000, 75000, 100000];

/** One-tap answer chips under a field. */
function Chips({ options, on, pick }: { options: string[]; on: (o: string) => boolean; pick: (o: string) => void }) {
  return (
    <div className="-mx-1 mt-1 flex flex-wrap gap-2">
      {options.map((o) => (
        <button type="button" key={o} onClick={() => pick(o)}
          className={cx("min-h-10 rounded-full px-3.5 text-sm font-semibold ring-1", on(o) ? "bg-slate-900 text-white ring-slate-900" : "bg-white text-slate-700 ring-slate-300")}>{o}</button>
      ))}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="flex flex-col gap-1.5"><label>{label}</label>{children}</div>;
}
