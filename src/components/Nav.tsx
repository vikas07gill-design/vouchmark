"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BRAND } from "@/lib/config";
import { useStore } from "@/lib/store";
import { cx } from "./ui";

const links = [
  { href: "/talent", label: "Find Talent" },
  { href: "/employer/shortlist", label: "My Shortlist" },
  { href: "/candidate/onboarding", label: "Get Verified" },
  { href: "/candidate/dashboard", label: "Candidate Dashboard" },
  { href: "/admin/evaluate", label: "Evaluator" },
];

export function Nav() {
  const path = usePathname();
  const { db } = useStore();
  const count = db.shortlist.length;
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center gap-6 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 font-bold text-slate-900">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-slate-900 text-amber-400">V✓</span>
          {BRAND}
        </Link>
        <nav className="flex flex-1 flex-wrap gap-1 text-sm">
          {links.map((l) => (
            <Link key={l.href} href={l.href}
              className={cx("rounded-md px-3 py-1.5 font-medium", path.startsWith(l.href) ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100")}>
              {l.label}
              {l.href === "/employer/shortlist" && count > 0 && <span className="ml-1.5 rounded-full bg-amber-400 px-1.5 text-xs text-slate-900">{count}</span>}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
