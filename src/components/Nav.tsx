"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { BRAND } from "@/lib/config";
import { useStore } from "@/lib/store";
import type { Role } from "@/lib/types";
import { cx } from "./ui";
import { Bell } from "./Bell";

const LINKS: Record<Role | "guest", { href: string; label: string }[]> = {
  guest: [
    { href: "/about", label: "How it works" },
    { href: "/learn", label: "Free Courses" },
    { href: "/salary", label: "Salary Guide" },
  ],
  candidate: [
    { href: "/candidate/dashboard", label: "My Dashboard" },
    { href: "/jobs", label: "Jobs" },
    { href: "/learn", label: "Learn" },
    { href: "/candidate/resume", label: "Resume" },
    { href: "/candidate/documents", label: "My Documents" },
    { href: "/candidate/offers", label: "Offers" },
    { href: "/salary", label: "Salary Guide" },
  ],
  company: [
    { href: "/employer/hiring", label: "Hiring Board" },
    { href: "/talent", label: "Find Talent" },
    { href: "/employer/post", label: "Post a Job" },
    { href: "/employer/shortlist", label: "Shortlist" },
    { href: "/employer/billing-and-unlocks", label: "Billing" },
  ],
  owner: [
    { href: "/admin", label: "Owner Dashboard" },
    { href: "/employer/hiring", label: "All Hiring" },
    { href: "/admin/evaluate", label: "Evaluations" },
    { href: "/admin/training", label: "Training" },
    { href: "/talent", label: "All Accountants" },
    { href: "/admin/offers", label: "Offers" },
  ],
};

/** The "Cc" mark: white C + orange c on dark navy, same look as the Instagram logo. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cx("grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#111827] shadow-sm ring-1 ring-white/10", className)}>
      <span className="flex items-baseline text-[17px] font-black leading-none tracking-tighter">
        <span className="text-white">{BRAND[0]}</span>
        <span className="bg-gradient-to-br from-amber-400 to-orange-500 bg-clip-text text-[13px] text-transparent">{BRAND[0].toLowerCase()}</span>
      </span>
    </span>
  );
}

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-slate-900">
      <LogoMark />
      {BRAND}
    </Link>
  );
}

export function Nav() {
  const path = usePathname();
  const router = useRouter();
  const { ready, role, me, company, myShortlist, logout } = useStore();
  const [open, setOpen] = useState(false);
  const links = LINKS[(ready && role) || "guest"];
  const who = role === "candidate" ? me?.contact.fullName : role === "company" ? company?.name : role === "owner" ? "Owner" : undefined;
  const badge = role === "candidate" ? "Job seeker" : role === "company" ? "Employer" : role === "owner" ? "Owner" : "";
  const active = (href: string) => (href === "/admin" ? path === "/admin" : path.startsWith(href));
  const linkCls = (href: string) =>
    cx("rounded-full px-3.5 py-2 text-sm font-medium transition", active(href) ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900");
  // A shared resume link (/r/...) shows only the resume: no menu, no bell, no login details.
  if (path.startsWith("/r/")) {
    return (
      <header className="border-b border-slate-200/70 bg-white">
        <div className="mx-auto flex max-w-7xl items-center px-4 py-3"><Logo /></div>
      </header>
    );
  }
  const out = async () => {
    if (role === "owner") await fetch("/api/owner-logout", { method: "POST" }).catch(() => {});
    await logout();
    router.push(role === "owner" ? "/owner" : "/login");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/80 backdrop-blur-lg">
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3">
        <Logo />
        <nav className="ml-6 hidden flex-1 items-center gap-1 lg:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className={linkCls(l.href)}>
              {l.label}
              {l.href === "/employer/shortlist" && myShortlist.length > 0 && <span className="ml-1.5 rounded-full bg-amber-400 px-1.5 text-xs font-bold text-slate-900">{myShortlist.length}</span>}
            </Link>
          ))}
        </nav>
        <div className="ml-auto hidden items-center gap-3 lg:flex">
          {who ? (
            <>
              <Bell />
              <span className="text-right leading-tight">
                <span className="block max-w-56 truncate text-sm font-semibold text-slate-900">{who}</span>
                <span className="block text-xs text-slate-500">{badge} login</span>
              </span>
              <button onClick={out} className="rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-slate-300 hover:bg-slate-50">Log out</button>
            </>
          ) : (
            <Link href="/login" className="rounded-full bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-700">Log in</Link>
          )}
        </div>
        <span className="ml-auto lg:hidden">{who && <Bell />}</span>
        <button className="rounded-lg p-2 ring-1 ring-slate-200 lg:hidden" onClick={() => setOpen(!open)} aria-label="Menu">
          <svg viewBox="0 0 20 20" className="h-5 w-5" fill="currentColor"><path d="M3 5h14v2H3zm0 4h14v2H3zm0 4h14v2H3z" /></svg>
        </button>
      </div>
      {open && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 lg:hidden" onClick={() => setOpen(false)}>
          {who && <p className="px-2 pb-2 text-sm"><b>{who}</b> <span className="text-slate-500">· {badge} login</span></p>}
          {links.map((l) => <Link key={l.href} href={l.href} className="block rounded-lg px-2 py-2 text-slate-700 hover:bg-slate-50">{l.label}</Link>)}
          {who ? (
            <button onClick={out} className="mt-1 block w-full rounded-lg px-2 py-2 text-left font-semibold text-slate-900 hover:bg-slate-50">Log out</button>
          ) : (
            <Link href="/login" className="mt-1 block rounded-lg px-2 py-2 font-semibold text-slate-900 hover:bg-slate-50">Log in</Link>
          )}
        </div>
      )}
    </header>
  );
}
