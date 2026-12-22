"use client";
import { BRAND, BROWSE_FEE, FREE_NOW } from "@/lib/config";
import { inr, todayISO } from "@/lib/format";
import { OVERDUE_PAUSE_DAYS, overdueDays } from "@/lib/engine";
import Link from "next/link";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import type { Role } from "@/lib/types";
import { Card } from "./ui";

export const ROLE_LABEL: Record<Role, string> = { candidate: "Job seeker", company: "Employer", owner: "Owner" };
export const homeFor = (r: Role) => (r === "candidate" ? "/candidate/dashboard" : r === "company" ? "/employer/hiring" : "/admin");

const PUBLIC = ["/login", "/owner", "/about", "/r/", "/candidate/onboarding", "/employer/signup", "/salary", "/privacy", "/terms", "/refund-policy", "/contact", "/learn", "/govt-jobs"];
const RULES: { prefix: string; roles: Role[] }[] = [
  { prefix: "/candidate", roles: ["candidate"] },
  { prefix: "/jobs", roles: ["candidate"] },
  { prefix: "/talent", roles: ["company", "owner"] },
  { prefix: "/resume", roles: ["company", "owner"] },
  { prefix: "/employer/hiring", roles: ["company", "owner"] },
  { prefix: "/employer", roles: ["company"] },
  { prefix: "/admin", roles: ["owner"] },
  { prefix: "/invoice", roles: ["company", "owner"] },
];

/** Demo access control: each portal only shows its own pages. */
export function RoleGate({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const { ready, role, logout, company, companyAccess, db } = useStore();
  const late = role === "company" && company ? overdueDays(db, company.id, todayISO()) : 0;
  const isPublic = path === "/" || PUBLIC.some((p) => path.startsWith(p)) || (!role && path.startsWith("/jobs")); // visitors see open jobs; applying needs a login
  const rule = RULES.find((r) => path.startsWith(r.prefix));

  useEffect(() => {
    if (ready && !role && !isPublic) router.replace(path.startsWith("/admin") ? "/owner" : `/login?next=${encodeURIComponent(path)}`);
  }, [ready, role, isPublic, path, router]);

  if (isPublic) return <>{children}</>;
  if (!ready || !role) return null;
  if (rule && !rule.roles.includes(role)) {
    return (
      <Card className="mx-auto max-w-lg space-y-3 text-center">
        <p className="text-4xl">🔒</p>
        <h1 className="text-xl font-bold">This page is for {rule.roles.map((r) => ROLE_LABEL[r]).join(" / ")} logins</h1>
        <p className="text-sm text-slate-600">You are logged in as {ROLE_LABEL[role]}. Each side of {BRAND} only sees its own pages.</p>
        <div className="flex justify-center gap-2">
          <Link href={homeFor(role)} className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white">Go to my dashboard</Link>
          <button onClick={async () => { await logout(); router.push("/login"); }} className="rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-slate-300">Switch login</button>
        </div>
      </Card>
    );
  }
  return (
    <>
      {late > 0 && (
        <div className="mb-6 rounded-2xl bg-rose-50 p-4 text-sm text-rose-900 ring-1 ring-rose-200">
          <b>An invoice is {late} day{late === 1 ? "" : "s"} overdue.</b>{" "}
          {late > OVERDUE_PAUSE_DAYS ? "New unlocks are paused until it is settled." : `New unlocks pause after ${OVERDUE_PAUSE_DAYS} days overdue.`}{" "}
          <Link href="/employer/billing-and-unlocks" className="font-semibold underline">Open Billing</Link>
        </div>
      )}
      {role === "company" && companyAccess && companyAccess !== "active" && (
        <div className="mb-6 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">
          {companyAccess === "pending" ? (
            <><b>Your company account is awaiting approval.</b> {FREE_NOW ? "You can post jobs, search profiles and open contacts for free" : "You can post jobs for free"} as soon as our team verifies your GST details.</>
          ) : companyAccess === "none" ? (
            <><b>Posting jobs is free.</b> To search all profiles yourself, start the {inr(BROWSE_FEE)}/month browsing plan. <Link href="/employer/billing-and-unlocks" className="font-semibold underline">Start plan</Link></>
          ) : (
            <><b>Your {company?.subscription?.plan} ended on {company?.subscription?.end}.</b> Your history is safe and you can still post jobs for free. Renew to browse profiles again. <Link href="/employer/billing-and-unlocks" className="font-semibold underline">Renew for {inr(BROWSE_FEE)}</Link></>
          )}
        </div>
      )}
      {children}
    </>
  );
}
