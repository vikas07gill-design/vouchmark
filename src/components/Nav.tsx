"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { BRAND } from "@/lib/config";
import { useStore } from "@/lib/store";
import { cx } from "./ui";

const employer = [
  { href: "/talent", label: "Find Talent" },
  { href: "/salary", label: "Salary Guide" },
  { href: "/employer/post", label: "Post a Requirement" },
  { href: "/employer/hiring", label: "Hiring Board" },
];

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-slate-900">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-base text-white shadow-sm">G</span>
      {BRAND}
    </Link>
  );
}

export function Nav() {
  const path = usePathname();
  const { db } = useStore();
  const [open, setOpen] = useState(false);
  const count = db.shortlist.length;
  const linkCls = (href: string) =>
    cx("rounded-full px-3.5 py-2 text-sm font-medium transition", path.startsWith(href) ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900");

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/80 backdrop-blur-lg">
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3">
        <Logo />
        <nav className="ml-6 hidden flex-1 items-center gap-1 lg:flex">
          {employer.map((l) => <Link key={l.href} href={l.href} className={linkCls(l.href)}>{l.label}</Link>)}
        </nav>
        <div className="ml-auto hidden items-center gap-2 lg:flex">
          <Link href="/candidate/dashboard" className="text-sm font-medium text-slate-600 hover:text-slate-900">For Accountants</Link>
          <Link href="/employer/shortlist" className="relative rounded-full px-3.5 py-2 text-sm font-medium text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50">
            Shortlist
            {count > 0 && <span className="ml-1.5 rounded-full bg-amber-400 px-1.5 text-xs font-bold text-slate-900">{count}</span>}
          </Link>
          <Link href="/candidate/onboarding" className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700">Get Verified</Link>
        </div>
        <button className="ml-auto rounded-lg p-2 ring-1 ring-slate-200 lg:hidden" onClick={() => setOpen(!open)} aria-label="Menu">
          <svg viewBox="0 0 20 20" className="h-5 w-5" fill="currentColor"><path d="M3 5h14v2H3zm0 4h14v2H3zm0 4h14v2H3z" /></svg>
        </button>
      </div>
      {open && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 lg:hidden" onClick={() => setOpen(false)}>
          <p className="px-2 pb-1 text-xs font-semibold uppercase text-slate-400">Employers</p>
          {[...employer, { href: "/employer/shortlist", label: `Shortlist (${count})` }].map((l) => (
            <Link key={l.href} href={l.href} className="block rounded-lg px-2 py-2 text-slate-700 hover:bg-slate-50">{l.label}</Link>
          ))}
          <p className="px-2 pb-1 pt-3 text-xs font-semibold uppercase text-slate-400">Accountants</p>
          <Link href="/candidate/onboarding" className="block rounded-lg px-2 py-2 text-slate-700 hover:bg-slate-50">Get Verified</Link>
          <Link href="/candidate/dashboard" className="block rounded-lg px-2 py-2 text-slate-700 hover:bg-slate-50">My Dashboard</Link>
          <Link href="/candidate/resume" className="block rounded-lg px-2 py-2 text-slate-700 hover:bg-slate-50">My Resume &amp; Documents</Link>
        </div>
      )}
    </header>
  );
}
