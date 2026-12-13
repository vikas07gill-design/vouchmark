"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import type { Role } from "@/lib/types";
import { BRAND } from "@/lib/config";
import { homeFor } from "@/components/RoleGate";
import { cx } from "@/components/ui";

const SAMPLE_ACCOUNTANTS = ["vm101", "vm102", "vm104", "vm108", "vm111"];

export default function Login() {
  const { ready, db, login, role } = useStore();
  const router = useRouter();
  if (!ready) return null;

  const go = (r: Role, id?: string) => {
    login(r, id);
    const next = new URLSearchParams(window.location.search).get("next");
    router.push(next && next.startsWith("/") ? next : homeFor(r));
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div className="text-center">
        <p className="inline-flex rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">Demo login · no password or OTP needed</p>
        <h1 className="mt-4 text-4xl font-extrabold tracking-tight">Log in to {BRAND}</h1>
        <p className="mt-2 text-slate-600">Choose who you are. Each login sees only its own dashboard.</p>
        {role && <p className="mt-2 text-sm text-slate-500">Currently logged in as <b>{role}</b>. Picking another login switches you.</p>}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Portal
          tone="amber" icon="👩‍💼" title="Accountant" sub="Find jobs, build your resume, track interviews and offers."
        >
          {SAMPLE_ACCOUNTANTS.map((id) => {
            const c = db.candidates.find((x) => x.id === id);
            if (!c) return null;
            return (
              <Row key={id} onClick={() => go("candidate", id)} title={c.contact.fullName} sub={`${c.role} · ${c.city} · ${c.status}`} />
            );
          })}
          <Link href="/candidate/onboarding" className="block rounded-2xl border border-dashed border-slate-300 px-4 py-3 text-center text-sm font-semibold text-slate-700 hover:bg-slate-50">+ Create a new accountant profile</Link>
        </Portal>

        <Portal tone="sky" icon="🏢" title="Company" sub="Post jobs, search verified accountants, run interviews and hire.">
          {db.companies.map((c) => (
            <Row key={c.id} onClick={() => go("company", c.id)} title={c.name} sub={`${c.city} · ${c.approved ? c.subscription?.plan ?? "No plan" : "Awaiting approval"}`} />
          ))}
        </Portal>

        <Portal tone="slate" icon="🔑" title="Owner" sub="Money, pending payments, subscriptions, hiring completion and all contacts.">
          <Row onClick={() => go("owner")} title="Enter owner dashboard" sub="Full access to the whole site" dark />
          <p className="px-1 text-xs text-slate-500">Before launch this login gets a real password and OTP, and is never shown on the public site.</p>
        </Portal>
      </div>

      <p className="text-center text-sm text-slate-500">
        New here? <Link href="/about" className="font-semibold text-slate-900 underline">See how {BRAND} works</Link>
      </p>
    </div>
  );
}

function Portal({ tone, icon, title, sub, children }: { tone: "amber" | "sky" | "slate"; icon: string; title: string; sub: string; children: React.ReactNode }) {
  const top = { amber: "from-amber-400 to-orange-500", sky: "from-sky-500 to-indigo-600", slate: "from-slate-700 to-slate-950" }[tone];
  return (
    <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      <div className={cx("bg-gradient-to-br p-6 text-white", top)}>
        <p className="text-3xl">{icon}</p>
        <h2 className="mt-2 text-xl font-extrabold">{title}</h2>
        <p className="text-sm text-white/85">{sub}</p>
      </div>
      <div className="space-y-2 p-4">{children}</div>
    </div>
  );
}

function Row({ title, sub, onClick, dark }: { title: string; sub: string; onClick: () => void; dark?: boolean }) {
  return (
    <button onClick={onClick} className={cx("flex w-full items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left transition", dark ? "bg-slate-900 text-white hover:bg-slate-800" : "bg-slate-50 hover:bg-slate-100")}>
      <span>
        <span className="block text-sm font-semibold">{title}</span>
        <span className={cx("block text-xs", dark ? "text-slate-400" : "text-slate-500")}>{sub}</span>
      </span>
      <span className={dark ? "text-slate-400" : "text-slate-400"}>→</span>
    </button>
  );
}
