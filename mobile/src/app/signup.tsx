import { useState } from "react";
import { router } from "expo-router";
import { act } from "../lib/api";
import { useAuth } from "../lib/auth";
import { Button, Err, Field, Muted, Screen } from "../components/ui";

/** First login with a new email: a short form, then the account is made and you're in. */
export default function Signup() {
  const { me, reload, logout } = useAuth();
  const company = me?.role === "company";
  const email = me?.view.pendingEmail ?? "";
  const [f, setF] = useState({ name: "", phone: "", role: "", city: "", years: "", salary: "", contactName: "", gst: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));

  const save = async () => {
    setErr(""); setBusy(true);
    try {
      if (company) await act("createCompany", { name: f.name, city: f.city, address: "", gst: f.gst, contactName: f.contactName, phone: f.phone, email });
      else await act("createCandidate", {
        role: f.role, city: f.city, experienceYears: Number(f.years) || 0, skills: [], expectedSalary: Number(f.salary) || 0,
        contact: { fullName: f.name, phone: f.phone, email, currentEmployer: "", resumeFile: "" },
      });
      await reload();
      router.replace("/");
    } catch (e) { setErr((e as Error).message); setBusy(false); }
  };

  return (
    <Screen>
      <Muted>{`Logged in as ${email}. A few details and you're done.`}</Muted>
      <Field label={company ? "Company name" : "Full name"} value={f.name} onChangeText={set("name")} />
      <Field label="Mobile number" value={f.phone} onChangeText={set("phone")} keyboardType="phone-pad" maxLength={10} placeholder="10 digits" />
      {company ? (
        <>
          <Field label="Your name (contact person)" value={f.contactName} onChangeText={set("contactName")} />
          <Field label="City" value={f.city} onChangeText={set("city")} />
          <Field label="GST number (optional)" value={f.gst} onChangeText={set("gst")} autoCapitalize="characters" />
          <Muted>Our team approves new employers before they can post jobs.</Muted>
        </>
      ) : (
        <>
          <Field label="Job you want (e.g. Accountant, Sales Executive)" value={f.role} onChangeText={set("role")} />
          <Field label="City" value={f.city} onChangeText={set("city")} />
          <Field label="Years of experience" value={f.years} onChangeText={set("years")} keyboardType="number-pad" />
          <Field label="Expected in-hand salary per month (₹)" value={f.salary} onChangeText={set("salary")} keyboardType="number-pad" />
        </>
      )}
      <Err msg={err} />
      <Button title="Create account" onPress={save} busy={busy} disabled={!f.name.trim() || f.phone.replace(/\D/g, "").length !== 10} />
      <Button title="Log out" kind="ghost" onPress={async () => { await logout(); router.replace("/login"); }} />
    </Screen>
  );
}
