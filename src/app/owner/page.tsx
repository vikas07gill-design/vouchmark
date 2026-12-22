"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { Button, Card } from "@/components/ui";

// Private owner login. Not linked from anywhere on the site.
export default function OwnerLogin() {
  const { login } = useStore();
  const router = useRouter();
  const [needsCode, setNeedsCode] = useState<boolean | null>(null);
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/owner-status", { cache: "no-store" })
      .then((r) => r.json())
      .then((s: { authed: boolean; passcodeSet: boolean }) => {
        if (s.authed) login("owner").then(() => router.replace("/admin"));
        else setNeedsCode(s.passcodeSet);
      })
      .catch(() => setNeedsCode(true));
  }, [login, router]);

  const enter = async () => {
    setBusy(true); setErr("");
    const r = await fetch("/api/owner-login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ passcode: code }) });
    setBusy(false);
    if (!r.ok) {
      const j = (await r.json().catch(() => ({}))) as { error?: string };
      setErr(j.error ?? "Wrong passcode.");
      return;
    }
    await login("owner");
    router.replace("/admin");
  };

  if (needsCode === null) return null;
  return (
    <Card className="mx-auto max-w-md space-y-4">
      <p className="text-3xl">🔑</p>
      <h1 className="text-2xl font-extrabold">Owner access</h1>
      {needsCode ? (
        <>
          <p className="text-sm text-slate-600">Enter the owner passcode.</p>
          <input type="password" autoComplete="current-password" value={code} onChange={(e) => setCode(e.target.value)} onKeyDown={(e) => e.key === "Enter" && code && enter()} className="w-full" placeholder="Passcode" />
          {err && <p className="text-sm text-rose-600">{err}</p>}
          <Button variant="main" className="w-full" disabled={!code || busy} onClick={enter}>Enter owner dashboard</Button>
        </>
      ) : (
        <>
          <p className="rounded-xl bg-slate-50 p-3 text-sm text-navy">
            No passcode is set yet, so this private address is the only lock. To add one, set <b>OWNER_PASSCODE</b> in your hosting environment variables.
          </p>
          <Button variant="main" className="w-full" disabled={busy} onClick={enter}>Enter owner dashboard</Button>
        </>
      )}
    </Card>
  );
}
