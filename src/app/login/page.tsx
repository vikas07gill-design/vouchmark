"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import type { Role } from "@/lib/types";
import { BRAND } from "@/lib/config";
import { homeFor, ROLE_LABEL } from "@/components/RoleGate";
import { LogoMark } from "@/components/Nav";
import { Card, cx } from "@/components/ui";
import { JourneyStory } from "@/components/JourneyStory";

type Side = "job" | "hire";
const digits = (s: string) => s.replace(/\D/g, "").slice(-10);

export default function Login() {
  const { ready, db, role, me, company, login, logout, requestOtp, verifyOtp } = useStore();
  const router = useRouter();
  const [side, setSide] = useState<Side>("job");
  const [method, setMethod] = useState<"email" | "phone">("email");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [code, setCode] = useState("");
  const [demoCode, setDemoCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  /** Logging in on this page right now: keep the form until the next page opens. */
  const [entering, setEntering] = useState(false);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("as") === "hire") setSide("hire");
  }, []);
  if (!ready) return null;

  const next = () => {
    const n = new URLSearchParams(window.location.search).get("next");
    return n && n.startsWith("/") && !n.startsWith("//") ? n : undefined;
  };
  const go = async (r: Role, id?: string) => {
    setBusy(true); setEntering(true);
    const ok = await login(r, id);
    setBusy(false);
    if (!ok) setEntering(false);
    if (ok) router.push(next() ?? homeFor(r));
  };

  const sendCode = async () => {
    setMsg(""); setBusy(true);
    const r = await requestOtp(target);
    setBusy(false);
    if (!r.ok) return setMsg(r.error ?? "Couldn't send the code.");
    setDemoCode(r.demoCode ?? "");
    setCode("");
    setStep("code");
  };

  const checkCode = async () => {
    setMsg(""); setBusy(true); setEntering(true);
    const r = await verifyOtp(target, code, side);
    setBusy(false);
    if (!r.ok) { setEntering(false); return setMsg(r.error ?? "That code didn't work."); }
    if (r.isNew) return router.push(side === "job" ? "/candidate/onboarding" : "/employer/signup");
    const role: Role = side === "job" ? "candidate" : "company";
    router.push(next() ?? homeFor(role));
  };

  const target = method === "email" ? email.trim().toLowerCase() : digits(phone);
  const valid = method === "email" ? /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(target) : target.length === 10;

  // This browser is still logged in (a login lasts 30 days): say so instead of showing an empty login form.
  if (role && !entering) {
    const who = role === "candidate" ? me?.contact.fullName : role === "company" ? company?.name : undefined;
    const out = async () => {
      setBusy(true);
      if (role === "owner") await fetch("/api/owner-logout", { method: "POST" }).catch(() => {});
      await logout();
      setBusy(false);
    };
    return (
      <>
        <Card className="mx-auto max-w-md space-y-4 text-center">
          <h1 className="text-2xl font-extrabold tracking-tight">You&apos;re already logged in</h1>
          <p className="text-sm text-slate-600">This browser is logged in as {who ? <><b>{who}</b> ({ROLE_LABEL[role]})</> : <b>{ROLE_LABEL[role]}</b>}. On a shared phone or computer, log out when you finish.</p>
          <button disabled={busy} onClick={() => router.push(next() ?? homeFor(role))} className="w-full rounded-xl bg-slate-900 py-3.5 text-sm font-bold text-white transition hover:bg-slate-800">Go to my dashboard</button>
          <button disabled={busy} onClick={out} className="w-full rounded-xl py-3.5 text-sm font-bold text-slate-900 ring-1 ring-slate-300 transition hover:bg-slate-50">{busy ? "Logging out…" : "Log out and use another account"}</button>
        </Card>
        <JourneyStory />
      </>
    );
  }

  return (
    <>
    <div className="mx-auto grid max-w-5xl overflow-hidden rounded-[2rem] bg-white shadow-xl ring-1 ring-slate-200 lg:grid-cols-[1fr_1.1fr]">
      {/* Brand panel */}
      <div className="relative hidden overflow-hidden bg-slate-950 p-10 text-white lg:block">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-amber-500/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-10 h-72 w-72 rounded-full bg-orange-600/20 blur-3xl" />
        <div className="relative flex h-full flex-col">
          <p className="flex items-center gap-2 text-lg font-extrabold">
            <LogoMark />{BRAND}
          </p>
          <h1 className="mt-12 text-4xl font-extrabold leading-tight">
            {side === "job" ? <>Get hired for<br />what you can <span className="text-amber-400">prove.</span></> : <>Hire people who&apos;ve<br />already <span className="text-amber-400">proved it.</span></>}
          </h1>
          <ul className="mt-8 space-y-4 text-sm text-slate-300">
            {(side === "job"
              ? ["Free profile and a resume link you can share anywhere", "Skill badge and your market salary standard", "Interviews, offers and joining tracked in one place"]
              : ["Skill-tested candidates with their expected in-hand salary", "Contacts stay private until you choose to unlock", "Interviews, offers and joining tracked in one place"]
            ).map((t) => (
              <li key={t} className="flex gap-3"><span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-500/20 text-xs text-emerald-300">✓</span>{t}</li>
            ))}
          </ul>
          <p className="mt-auto pt-10 text-xs text-slate-500">For every kind of job: sales, IT, support, operations, HR, accounts and more.</p>
        </div>
      </div>

      {/* Form */}
      <div className="p-8 sm:p-10">
        <h2 className="text-2xl font-extrabold tracking-tight">Welcome to {BRAND}</h2>
        <p className="mt-1 text-sm text-slate-500">Log in or create an account in seconds.</p>

        <div className="mt-6 grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-1.5">
          {([["job", "🔍", "Find a job"], ["hire", "🏢", "Hire people"]] as const).map(([k, icon, label]) => (
            <button key={k} onClick={() => { setSide(k); setMsg(""); }}
              className={cx("rounded-xl px-4 py-3 text-sm font-bold transition", side === k ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800")}>
              <span className="mr-1.5">{icon}</span>{label}
            </button>
          ))}
        </div>

        {step === "phone" ? (
          <>
            <div className="mt-6 flex items-center justify-between">
              <label className="text-sm font-semibold text-slate-700">{method === "email" ? (side === "job" ? "Email ID" : "Work email ID") : side === "job" ? "Mobile number" : "Work mobile number"}</label>
              {(db.smsLogin || method === "phone") && <button className="text-xs font-semibold text-slate-500 underline" onClick={() => { setMethod(method === "email" ? "phone" : "email"); setMsg(""); }}>
                {method === "email" ? "Use mobile number instead" : "Use email ID instead"}
              </button>}
            </div>
            {method === "email" ? (
              <input type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && valid && !busy && sendCode()} className="mt-1.5 w-full px-3 py-3 text-base" />
            ) : (
            <div className="mt-1.5 flex overflow-hidden rounded-xl ring-1 ring-slate-300 focus-within:ring-2 focus-within:ring-slate-900">
              <span className="grid place-items-center bg-slate-50 px-3 text-sm font-semibold text-slate-600">+91</span>
              <input inputMode="numeric" autoComplete="tel-national" placeholder="98xxx xxxxx" value={phone} onChange={(e) => setPhone(e.target.value)} onKeyDown={(e) => e.key === "Enter" && valid && !busy && sendCode()}
                className="min-w-0 flex-1 !rounded-none !border-0 px-3 py-3 text-base !ring-0 focus:outline-none" />
            </div>
            )}
            <button disabled={!valid || busy} onClick={sendCode} className="mt-4 w-full rounded-xl bg-slate-900 py-3.5 text-sm font-bold text-white transition hover:bg-slate-800 disabled:bg-slate-300">
              {busy ? "Sending…" : "Send one-time code"}
            </button>
            <p className="mt-2 text-center text-xs text-slate-400">We&apos;ll send a 6-digit code to this {method === "email" ? "email" : "number"}. New here? The same step creates your account.</p>
            <p className="mt-2 text-center text-xs text-slate-400">By continuing you agree to our <Link href="/terms" className="underline">Terms of Use</Link> and <Link href="/privacy" className="underline">Privacy Policy</Link>.</p>
          </>
        ) : (
          <>
            <label className="mt-6 block text-sm font-semibold text-slate-700">Enter the 6-digit code sent to {method === "email" ? target : `+91 ${target}`}</label>
            <input inputMode="numeric" autoComplete="one-time-code" name="one-time-code" placeholder="••••••" value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              onPaste={(e) => { const d = e.clipboardData.getData("text").replace(/\D/g, ""); if (d) { e.preventDefault(); setCode(d.slice(0, 6)); } }}
              onKeyDown={(e) => e.key === "Enter" && code.length === 6 && !busy && checkCode()} className="mt-1.5 w-full text-center text-2xl tracking-[0.5em]" autoFocus />
            {demoCode && <p className="mt-2 rounded-xl bg-sky-50 p-3 text-sm text-sky-900">Test mode ({method === "email" ? "email" : "SMS"} not connected yet): your code is <b className="tracking-widest">{demoCode}</b></p>}
            <button disabled={code.length !== 6 || busy} onClick={checkCode} className="mt-4 w-full rounded-xl bg-slate-900 py-3.5 text-sm font-bold text-white transition hover:bg-slate-800 disabled:bg-slate-300">
              {busy ? "Checking…" : "Verify and continue"}
            </button>
            <div className="mt-2 flex justify-between text-xs text-slate-500">
              <button className="underline" onClick={() => { setStep("phone"); setMsg(""); }}>Change {method === "email" ? "email" : "number"}</button>
              <button className="underline" disabled={busy} onClick={sendCode}>Send a new code</button>
            </div>
          </>
        )}
        {msg && <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{msg}</p>}

        {db.demoMode && <>
        <div className="my-6 flex items-center gap-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
          <span className="h-px flex-1 bg-slate-200" />or try a demo account<span className="h-px flex-1 bg-slate-200" />
        </div>

        <div className="space-y-2">
          {db.demoAccounts.filter((a) => a.role === (side === "job" ? "candidate" : "company")).map((a) => (
            <Demo key={a.id} initials={a.title} title={a.title} sub={a.sub} onClick={() => !busy && go(a.role, a.id)} />
          ))}
        </div>
        </>}

        <p className="mt-6 text-center text-sm text-slate-500">
          {side === "job" ? (
            <>New here? Verify your email above and we&apos;ll create your free profile. <Link href="/about" className="font-semibold text-slate-900 underline">How it works</Link></>
          ) : (
            <>New employer? Verify your email above to register, or <Link href="/about" className="font-semibold text-slate-900 underline">see how {BRAND} works</Link></>
          )}
        </p>
      </div>
    </div>
    <JourneyStory />
    </>
  );
}

function Demo({ initials, title, sub, onClick }: { initials: string; title: string; sub: string; onClick: () => void }) {
  const ini = initials.split(" ").filter((w) => /[A-Za-z]/.test(w[0] ?? "")).map((w) => w[0]).slice(0, 2).join("");
  return (
    <button onClick={onClick} className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left ring-1 ring-slate-200 transition hover:bg-slate-50 hover:ring-slate-300">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-amber-100 to-orange-100 text-xs font-bold text-orange-800">{ini}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-slate-900">{title}</span>
        <span className="block truncate text-xs text-slate-500">{sub}</span>
      </span>
      <span className="text-slate-300">→</span>
    </button>
  );
}
