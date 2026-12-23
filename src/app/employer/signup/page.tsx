"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { Button, Card, PageHeader } from "@/components/ui";

// Employer registration. Opens after the work email (or mobile) is verified by a one-time code.
// New employers wait for the owner's approval before they can unlock profiles or post jobs.
export default function EmployerSignup() {
  const router = useRouter();
  const { ready, db, company, createCompany } = useStore();
  const forMe = db.session?.role !== "candidate";
  const verified = db.pendingPhone && forMe ? db.pendingPhone : "";
  const vEmail = db.pendingEmail && forMe ? db.pendingEmail : "";
  const [f, setF] = useState({ name: "", city: "", address: "", gst: "", contactName: "", phone: "", email: "" });
  const set = (k: keyof typeof f, v: string) => setF((x) => ({ ...x, [k]: v }));

  useEffect(() => {
    if (!ready) return;
    if (company) router.replace("/employer/hiring");
    else if (!verified && !vEmail && !db.demoMode) router.replace("/login?as=hire");
  }, [ready, company, verified, vEmail, db.demoMode, router]);
  if (!ready) return null;

  const gstOk = !f.gst || /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(f.gst.toUpperCase());
  const valid = f.name.trim() && f.city.trim() && f.contactName.trim() && /\S+@\S+\.\S+/.test(vEmail || f.email) && gstOk && (verified || f.phone.replace(/\D/g, "").length >= 10);

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader eyebrow="For employers" title="Register your company" sub="We check every company before it can unlock profiles or post jobs. Approval usually takes one working day." />
      <Card className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <L label="Company name"><input value={f.name} onChange={(e) => set("name", e.target.value)} /></L>
          <L label="City"><input value={f.city} onChange={(e) => set("city", e.target.value)} /></L>
          <L label="Office address" wide><input value={f.address} onChange={(e) => set("address", e.target.value)} /></L>
          <L label="GSTIN (optional)"><input value={f.gst} onChange={(e) => set("gst", e.target.value.toUpperCase())} placeholder="07ABCDE1234F1Z5" />{!gstOk && <span className="text-xs text-rose-600">That GSTIN doesn&apos;t look right.</span>}</L>
          <L label="Your name"><input value={f.contactName} onChange={(e) => set("contactName", e.target.value)} /></L>
          <L label="Work mobile">
            {verified ? <><input value={`+91 ${verified}`} readOnly /><span className="text-xs text-emerald-700">✓ Verified</span></> : <input value={f.phone} onChange={(e) => set("phone", e.target.value)} placeholder="+91 98xxx xxxxx" />}
          </L>
          <L label="Work email">{vEmail ? <><input value={vEmail} readOnly /><span className="text-xs text-emerald-700">✓ Verified</span></> : <input type="email" value={f.email} onChange={(e) => set("email", e.target.value)} />}</L>
        </div>
        <div className="flex items-center justify-between gap-4">
          <p className="text-xs text-slate-500">By registering you agree to keep candidate contact details private and to pay the fees shown before you unlock or hire.</p>
          <Button variant="main" disabled={!valid} onClick={() => {
            const id = createCompany({ ...f, email: vEmail || f.email, gst: f.gst.toUpperCase(), phone: verified || f.phone });
            if (id) setTimeout(() => router.push("/employer/hiring"), 400);
          }}>Register</Button>
        </div>
      </Card>
    </div>
  );
}

function L({ label, wide, children }: { label: string; wide?: boolean; children: React.ReactNode }) {
  return <label className={`flex flex-col gap-1 text-sm font-medium text-slate-700 ${wide ? "sm:col-span-2" : ""}`}>{label}{children}</label>;
}
