"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { BRAND } from "@/lib/config";
import { useStore } from "@/lib/store";
import type { Role } from "@/lib/types";
import type { View } from "@/lib/view";
import { cx } from "./ui";
import { Bell } from "./Bell";
import { ROLE_LABEL } from "./RoleGate";

type NavItem = { href: string; label: string; icon: IconName };
type IconName = "home" | "jobs" | "resume" | "folder" | "board" | "search" | "plus" | "star" | "money" | "people" | "more";

/** Main sections: the phone bottom bar (4 + More) and the desktop top menu. */
const MAIN: Record<Role, NavItem[]> = {
  candidate: [
    { href: "/candidate/dashboard", label: "Home", icon: "home" },
    { href: "/jobs", label: "Jobs", icon: "jobs" },
    { href: "/candidate/resume", label: "Resume", icon: "resume" },
    { href: "/candidate/documents", label: "Documents", icon: "folder" },
  ],
  company: [
    { href: "/employer/hiring", label: "Hiring", icon: "board" },
    { href: "/talent", label: "Find talent", icon: "search" },
    { href: "/employer/post", label: "Post job", icon: "plus" },
    { href: "/employer/shortlist", label: "Shortlist", icon: "star" },
  ],
  owner: [
    { href: "/admin", label: "Today", icon: "home" },
    { href: "/admin?s=money", label: "Money", icon: "money" },
    { href: "/admin?s=people", label: "People", icon: "people" },
    { href: "/admin?s=hiring", label: "Hiring", icon: "board" },
  ],
};
/** Everything else lives under "More". */
const MORE: Record<Role, { href: string; label: string }[]> = {
  candidate: [
    { href: "/govt-jobs", label: "Govt Jobs" },
    { href: "/learn", label: "Learn" },
    { href: "/candidate/offers", label: "Offers" },
    { href: "/salary", label: "Salary Guide" },
  ],
  company: [
    { href: "/employer/billing-and-unlocks", label: "Billing" },
    { href: "/salary", label: "Salary Guide" },
  ],
  owner: [
    { href: "/admin?s=settings", label: "Settings & backups" },
    { href: "/admin/evaluate", label: "Evaluations" },
    { href: "/admin/training", label: "Training" },
    { href: "/admin/offers", label: "Offers" },
    { href: "/employer/hiring", label: "All hiring boards" },
    { href: "/talent", label: "All candidates" },
  ],
};
/** "Learn" shows only when a course is open or the person is already in one. */
const moreFor = (r: Role, db: View) => MORE[r].filter((l) => l.href !== "/learn" || db.coursesReady.length > 0 || db.enrollments.length > 0);
const GUEST = [
  { href: "/jobs", label: "Find jobs" },
  { href: "/about", label: "For employers" },
  { href: "/salary", label: "Salary Guide" },
];

const ICONS: Record<IconName, string> = {
  home: "M3 10l7-6 7 6v7h-5v-4H8v4H3z",
  jobs: "M3 7h14v9H3zM7 7V5h6v2",
  resume: "M6 3h6l3 3v11H5V3zM8 10h5M8 13h5",
  folder: "M3 5h5l2 2h7v9H3z",
  board: "M3 4h4v12H3zM8 4h4v8H8zM13 4h4v5h-4z",
  search: "M9 4a5 5 0 110 10A5 5 0 019 4zm4 9l4 4",
  plus: "M10 4v12M4 10h12",
  star: "M10 3l2 5h5l-4 3 2 5-5-3-5 3 2-5-4-3h5z",
  money: "M3 6h14v8H3zM10 8a2 2 0 110 4 2 2 0 010-4",
  people: "M7 5a2.5 2.5 0 110 5 2.5 2.5 0 010-5zM2.5 16c0-3.5 9-3.5 9 0M14 6a2 2 0 110 4 2 2 0 010-4zM13 12.5c2.5-.5 5 .5 5 3",
  more: "M4.5 10h.01M10 10h.01M15.5 10h.01",
};
function Icon({ name, className }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={cx("h-6 w-6", className)} fill="none" stroke="currentColor" strokeWidth={name === "more" ? 3 : 1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={ICONS[name]} />
    </svg>
  );
}

/** Is this menu link the page we're on? Handles /admin?s=... sections. */
function useActive() {
  const path = usePathname();
  const params = useSearchParams();
  const section = params.get("s") ?? "";
  return (href: string) => {
    const [base, q] = href.split("?");
    if (base === "/admin") return path === "/admin" && (q ? q === `s=${section}` : !section);
    return path.startsWith(base);
  };
}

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
  const active = useActive();
  const { ready, db, role, me, company, myShortlist, logout } = useStore();
  const [open, setOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const r = ready ? role : undefined;
  const who = r === "candidate" ? me?.contact.fullName : r === "company" ? company?.name : r === "owner" ? "Owner" : undefined;
  const badge = r ? ROLE_LABEL[r] : "";
  const linkCls = (on: boolean) =>
    cx("whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium transition lg:px-3.5 lg:py-2", on ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900");
  // A shared resume link (/r/...) shows only the resume: no menu, no bell, no login details.
  if (path.startsWith("/r/")) {
    return (
      <header className="border-b border-slate-200/70 bg-white">
        <div className="mx-auto flex max-w-6xl items-center px-4 py-3"><Logo /></div>
      </header>
    );
  }
  const out = async () => {
    if (role === "owner") await fetch("/api/owner-logout", { method: "POST" }).catch(() => {});
    await logout();
    router.push(role === "owner" ? "/owner" : "/login");
  };
  const more = r ? moreFor(r, db) : [];
  const moreOn = more.some((l) => active(l.href));

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/80 backdrop-blur-lg">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
        <Logo />
        <nav className="ml-4 hidden flex-1 items-center gap-0.5 md:flex lg:ml-6 lg:gap-1">
          {r ? (
            <>
              {MAIN[r].map((l) => (
                <Link key={l.href} href={l.href} className={linkCls(active(l.href))}>
                  {l.label}
                  {l.href === "/employer/shortlist" && myShortlist.length > 0 && <span className="ml-1.5 rounded-full bg-amber-400 px-1.5 text-xs font-bold text-slate-900">{myShortlist.length}</span>}
                </Link>
              ))}
              <div className="relative">
                <button onClick={() => setMoreOpen(!moreOpen)} className={linkCls(moreOn)} aria-expanded={moreOpen}>More ▾</button>
                {moreOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setMoreOpen(false)} />
                    <div className="absolute left-0 z-50 mt-2 w-56 rounded-2xl bg-white p-2 shadow-lg ring-1 ring-slate-200" onClick={() => setMoreOpen(false)}>
                      {more.map((l) => (
                        <Link key={l.href} href={l.href} className={cx("block rounded-xl px-3 py-2 text-sm", active(l.href) ? "bg-slate-100 font-semibold text-slate-900" : "text-slate-700 hover:bg-slate-50")}>{l.label}</Link>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </>
          ) : (
            GUEST.map((l) => <Link key={l.href} href={l.href} className={linkCls(active(l.href))}>{l.label}</Link>)
          )}
        </nav>
        <div className="ml-auto hidden items-center gap-2 md:flex lg:gap-3">
          {who ? (
            <>
              <Bell />
              <span className="hidden text-right leading-tight lg:block">
                <span className="block max-w-56 truncate text-sm font-semibold text-slate-900">{who}</span>
                <span className="block text-xs text-slate-500">{badge} login</span>
              </span>
              <button onClick={out} className="whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-semibold ring-1 ring-slate-300 hover:bg-slate-50 lg:px-4 lg:py-2">Log out</button>
            </>
          ) : (
            <Link href="/login" className="rounded-full bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-700">Log in</Link>
          )}
        </div>
        {/* Phone: logged-in users get the bottom bar, so the top only needs the bell. */}
        {who ? (
          <span className="ml-auto md:hidden"><Bell /></span>
        ) : (
          <button className="ml-auto grid h-11 w-11 place-items-center rounded-xl ring-1 ring-slate-200 md:hidden" onClick={() => setOpen(!open)} aria-label="Menu">
            <svg viewBox="0 0 20 20" className="h-5 w-5" fill="currentColor"><path d="M3 5h14v2H3zm0 4h14v2H3zm0 4h14v2H3z" /></svg>
          </button>
        )}
      </div>
      {open && !who && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden" onClick={() => setOpen(false)}>
          {GUEST.map((l) => <Link key={l.href} href={l.href} className="block rounded-lg px-2 py-3 text-slate-700 hover:bg-slate-50">{l.label}</Link>)}
          <Link href="/login" className="mt-1 block rounded-lg px-2 py-3 font-semibold text-slate-900 hover:bg-slate-50">Log in</Link>
        </div>
      )}
    </header>
  );
}

/** Phone-only bottom tab bar for logged-in users: 4 main sections + More. */
export function BottomBar() {
  const path = usePathname();
  const router = useRouter();
  const active = useActive();
  const { ready, db, role, me, company, myShortlist, logout } = useStore();
  const [sheet, setSheet] = useState(false);
  if (!ready || !role || path.startsWith("/r/")) return null;
  const who = role === "candidate" ? me?.contact.fullName : role === "company" ? company?.name : "Owner";
  const more = moreFor(role, db);
  const moreOn = more.some((l) => active(l.href));
  const out = async () => {
    if (role === "owner") await fetch("/api/owner-logout", { method: "POST" }).catch(() => {});
    await logout();
    router.push(role === "owner" ? "/owner" : "/login");
  };
  const tab = (on: boolean) => cx("flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold", on ? "text-amber-400" : "text-slate-400");

  return (
    <>
      <div className="h-20 md:hidden" aria-hidden />
      {sheet && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 md:hidden" onClick={() => setSheet(false)}>
          <div className="absolute inset-x-0 bottom-0 rounded-t-3xl bg-white p-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))]" onClick={(e) => e.stopPropagation()}>
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-200" />
            <p className="px-3 pb-2 text-sm"><b>{who}</b> <span className="text-slate-500">· {ROLE_LABEL[role]} login</span></p>
            {more.map((l) => (
              <Link key={l.href} href={l.href} onClick={() => setSheet(false)} className={cx("block rounded-xl px-3 py-3 text-base", active(l.href) ? "bg-slate-100 font-semibold" : "text-slate-700")}>{l.label}</Link>
            ))}
            <button onClick={() => { setSheet(false); out(); }} className="mt-1 block w-full rounded-xl px-3 py-3 text-left text-base font-semibold text-rose-600">Log out</button>
          </div>
        </div>
      )}
      <nav className="fixed inset-x-0 bottom-0 z-40 flex border-t border-slate-800 bg-[#111827] px-1 pb-[env(safe-area-inset-bottom)] md:hidden">
        {MAIN[role].map((l) => (
          <Link key={l.href} href={l.href} className={cx(tab(active(l.href)), "relative")}>
            <Icon name={l.icon} />
            {l.label}
            {l.href === "/employer/shortlist" && myShortlist.length > 0 && <span className="absolute right-[22%] top-1.5 rounded-full bg-amber-400 px-1.5 text-[10px] font-bold text-slate-900">{myShortlist.length}</span>}
          </Link>
        ))}
        <button onClick={() => setSheet(true)} className={tab(moreOn || sheet)}>
          <Icon name="more" />
          More
        </button>
      </nav>
    </>
  );
}
