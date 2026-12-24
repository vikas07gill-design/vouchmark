"use client";
import { useEffect, useState } from "react";
import { RoleOptions } from "@/components/RoleOptions";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import type { Skill } from "@/lib/types";
import { Button, Card, Lock, PageHeader, cx } from "@/components/ui";
import { SlotPicker } from "@/components/SlotPicker";
import { ResumeImport, pendingImport } from "@/components/ResumeImport";
import { skillsForRole } from "@/lib/roles";
import { NCR_CITIES, OPEN_ROLES } from "@/lib/focus";


export default function Onboarding() {
  const router = useRouter();
  const { createCandidate, me, db } = useStore();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [id, setId] = useState<string>("");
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
  const valid = f.fullName && /^[+\d\s-]{10,}$/.test(f.phone) && /\S+@\S+\.\S+/.test(f.email) && f.role && f.city && f.skills.length > 0;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader eyebrow="For job seekers" title="Create your free profile"
        sub="List yourself for free as an Untested profile, then book a live interview to earn a badge." />
      <ol className="mb-6 flex gap-2 text-sm">
        {["Your details", "Book interview", "Done"].map((s, i) => (
          <li key={s} className={cx("flex-1 rounded-lg px-3 py-2 font-medium", step === i + 1 ? "bg-royal text-white" : step > i + 1 ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-500")}>
            {i + 1}. {s}
          </li>
        ))}
      </ol>

      {step === 1 && (
        <Card className="space-y-6">
          {me && (
            <p className="rounded-lg bg-slate-50 p-3 text-sm text-navy">
              You already have a profile on this device. <button className="font-semibold underline" onClick={() => router.push("/candidate/dashboard")}>Go to your dashboard</button>
            </p>
          )}
          {!me && (
            <ResumeImport compact applyLabel="Fill the form for me" onApply={(p) => {
              setF((x) => ({
                ...x,
                fullName: x.fullName || p.fullName,
                phone: verified || x.phone ? x.phone : p.phone,
                email: vEmail || x.email ? x.email : p.email,
                city: x.city || p.city,
                role: p.role && OPEN_ROLES.includes(p.role) ? p.role : x.role,
                experienceYears: p.experienceYears ?? x.experienceYears,
                skills: [...new Set([...x.skills, ...p.skills])],
              }));
              pendingImport.save(p); // jobs, education etc. go into the resume once the profile exists
            }} />
          )}
          <fieldset className="space-y-3">
            <legend className="mb-2 flex items-center gap-2 font-semibold"><Lock /> Private details</legend>
            <p className="-mt-1 text-xs text-slate-500">Never shown on your public profile. Shared only after you are tested and an employer unlocks you under agreement.</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Full name"><input value={f.fullName} onChange={(e) => set("fullName", e.target.value)} /></Field>
              <Field label="Mobile"><input placeholder="+91 98xxx xxxxx" value={f.phone} readOnly={!!verified} onChange={(e) => set("phone", e.target.value)} />{verified && <span className="text-xs text-emerald-700">✓ Verified</span>}</Field>
              <Field label="Email"><input type="email" value={f.email} readOnly={!!vEmail} onChange={(e) => set("email", e.target.value)} />{vEmail && <span className="text-xs text-emerald-700">✓ Verified</span>}</Field>
              <Field label="Current employer (optional)"><input value={f.currentEmployer} onChange={(e) => set("currentEmployer", e.target.value)} /></Field>
            </div>
          </fieldset>
          <fieldset className="space-y-3">
            <legend className="mb-2 font-semibold">Public profile (visible to employers)</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Role"><select value={f.role} onChange={(e) => set("role", e.target.value)}><option value="" disabled>Pick your role</option><RoleOptions current={f.role} /></select></Field>
              <Field label="City"><input list="ncr" value={f.city} onChange={(e) => set("city", e.target.value)} /><datalist id="ncr">{NCR_CITIES.map((c) => <option key={c} value={c} />)}</datalist></Field>
              <Field label="Years of experience"><input type="number" min={0} max={40} value={f.experienceYears} onChange={(e) => set("experienceYears", Number(e.target.value))} /></Field>
              <Field label="Expected in-hand salary (₹ / month)"><input type="number" step={1000} min={0} value={f.expectedSalary} onChange={(e) => set("expectedSalary", Number(e.target.value))} /></Field>
            </div>
            <Field label="Skills you have (pick your role first)">
              <div className="flex flex-wrap gap-2">
                {[...new Set([...skillsForRole(f.role || "Accountant"), ...f.skills])].map((s) => (
                  <button type="button" key={s} onClick={() => set("skills", f.skills.includes(s) ? f.skills.filter((x) => x !== s) : [...f.skills, s])}
                    className={cx("rounded-full px-3 py-1 text-sm ring-1", f.skills.includes(s) ? "bg-royal text-white ring-navy" : "bg-white ring-slate-300")}>
                    {s}
                  </button>
                ))}
              </div>
            </Field>
          </fieldset>
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-500">You&apos;ll be listed as <b>Untested</b> until your interview.</p>
            <Button variant="main" disabled={!valid} onClick={() => {
              const { fullName, phone, email, currentEmployer, resumeFile, ...pub } = f;
              const nid = createCandidate({ ...pub, contact: { fullName, phone, email, currentEmployer, resumeFile } });
              if (!nid) return;
              setId(nid);
              setStep(2);
            }}>Create profile &amp; continue</Button>
          </div>
        </Card>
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
          <h2 className="text-xl font-semibold">Your profile is live</h2>
          <p className="text-slate-600">Employers can now see your anonymous preview. Your name and contact stay private.</p>
          <p className="text-sm text-slate-600">{pendingImport.peek() ? "Next: check your resume. We have filled in your jobs and education from your PDF." : "Next: build your resume. Fill in education and jobs (or upload your old resume PDF) and attach certificates."}</p>
          <div className="flex justify-center gap-2">
            <Button variant="main" onClick={() => router.push("/candidate/resume")}>Build my resume</Button>
            <Button variant="secondary" onClick={() => router.push("/candidate/dashboard")}>Open dashboard</Button>
          </div>
        </Card>
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="flex flex-col gap-1.5"><label>{label}</label>{children}</div>;
}
