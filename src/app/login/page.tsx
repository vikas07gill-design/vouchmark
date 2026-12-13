"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import type { Role } from "@/lib/types";
import { BRAND } from "@/lib/config";
import { homeFor } from "@/components/RoleGate";
import { cx } from "@/components/ui";

type Side = "job" | "hire";
const DEMO_SEEKERS = ["vm101", "vm102", "vm104", "vm111"];
const digits = (s: string) => s.replace(/\D/g, "").slice(-10);

export default function Login() {
  const { ready, db, login } = useStore();
  const router = useRouter();
  const [side, setSide] = useState<Side>("job");
  const [phone, setPhone] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("as") === "hire") setSide("hire");
  }, []);
  if (!ready) return null;

  const go = (r: Role, id?: string) => {
    login(r, id);
    const next = new URLSearchParams(window.location.search).get("next");
    router.push(next && next.startsWith("/") ? next : homeFor(r));
  };

  const cont = () => {
    setMsg("");
    const d = digits(phone);
    if (side === "job") {
      const c = db.candidates.find((x) => digits(x.contact.phone) === d);
      if (c) return go("candidate", c.id);
      return router.push(`/candidate/onboarding?phone=${d}`);
    }
    const co = db.companies.find((x) => digits(x.phone) === d);
    if (co) return go("company", co.id);
    setMsg("No employer account with this number yet. In the demo, pick a sample company below.");
  };

  const valid = digits(phone).length === 10;

  return (
    <div className="mx-auto grid max-w-5xl overflow-hidden rounded-[2rem] bg-white shadow-xl ring-1 ring-slate-200 lg:grid-cols-[1fr_1.1fr]">
      {/* Brand panel */}
      <div className="relative hidden overflow-hidden bg-slate-950 p-10 text-white lg:block">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-amber-500/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-10 h-72 w-72 rounded-full bg-orange-600/20 blur-3xl" />
        <div className="relative flex h-full flex-col">
          <p className="flex items-center gap-2 text-lg font-extrabold">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500">G</span>{BRAND}
          </p>
          <h1 className="mt-12 text-4xl font-extrabold leading-tight">
            {side === "job" ? <>Get hired for<br />what you can <span className="text-amber-400">prove.</span></> : <>Hire people who&apos;ve<br />already <span className="text-amber-400">proved it.</span></>}
          </h1>
          <ul className="mt-8 space-y-4 text-sm text-slate-300">
            {(side === "job"
              ? ["Free profile and a resume link you can share anywhere", "Skill badge and a verified salary range", "Interviews, offers and joining tracked in one place"]
              : ["Skill-tested candidates with verified salary ranges", "Contacts stay private until you choose to unlock", "Interviews, offers and joining tracked in one place"]
            ).map((t) => (
              <li key={t} className="flex gap-3"><span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-500/20 text-xs text-emerald-300">✓</span>{t}</li>
            ))}
          </ul>
          <p className="mt-auto pt-10 text-xs text-slate-500">Starting with accounting &amp; finance roles. More fields coming.</p>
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

        <label className="mt-6 block text-sm font-semibold text-slate-700">{side === "job" ? "Mobile number" : "Work mobile number"}</label>
        <div className="mt-1.5 flex overflow-hidden rounded-xl ring-1 ring-slate-300 focus-within:ring-2 focus-within:ring-slate-900">
          <span className="grid place-items-center bg-slate-50 px-3 text-sm font-semibold text-slate-600">+91</span>
          <input inputMode="numeric" placeholder="98xxx xxxxx" value={phone} onChange={(e) => setPhone(e.target.value)} onKeyDown={(e) => e.key === "Enter" && valid && cont()}
            className="min-w-0 flex-1 !rounded-none !border-0 px-3 py-3 text-base !ring-0 focus:outline-none" />
        </div>
        <button disabled={!valid} onClick={cont} className="mt-4 w-full rounded-xl bg-slate-900 py-3.5 text-sm font-bold text-white transition hover:bg-slate-800 disabled:bg-slate-300">
          Continue
        </button>
        <p className="mt-2 text-center text-xs text-slate-400">Demo: no OTP. A one-time code by SMS is added before launch.</p>
        {msg && <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{msg}</p>}

        <div className="my-6 flex items-center gap-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
          <span className="h-px flex-1 bg-slate-200" />or try a demo account<span className="h-px flex-1 bg-slate-200" />
        </div>

        <div className="space-y-2">
          {side === "job"
            ? DEMO_SEEKERS.map((id) => db.candidates.find((x) => x.id === id)).filter(Boolean).map((c) => (
                <Demo key={c!.id} initials={c!.contact.fullName} title={c!.contact.fullName} sub={`${c!.role} · ${c!.city}`} onClick={() => go("candidate", c!.id)} />
              ))
            : db.companies.map((c) => (
                <Demo key={c.id} initials={c.name} title={c.name} sub={`${c.city}${c.approved ? "" : " · awaiting approval"}`} onClick={() => go("company", c.id)} />
              ))}
        </div>

        <p className="mt-6 text-center text-sm text-slate-500">
          {side === "job" ? (
            <>New here? <Link href="/candidate/onboarding" className="font-semibold text-slate-900 underline">Create your free profile</Link></>
          ) : (
            <>Want to know more? <Link href="/about" className="font-semibold text-slate-900 underline">See how {BRAND} works</Link></>
          )}
        </p>
      </div>
    </div>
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
