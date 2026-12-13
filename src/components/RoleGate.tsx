"use client";
import { BRAND } from "@/lib/config";
import Link from "next/link";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import type { Role } from "@/lib/types";
import { Card } from "./ui";

export const ROLE_LABEL: Record<Role, string> = { candidate: "Job seeker", company: "Employer", owner: "Owner" };
export const homeFor = (r: Role) => (r === "candidate" ? "/candidate/dashboard" : r === "company" ? "/employer/hiring" : "/admin");

const PUBLIC = ["/login", "/owner", "/about", "/r/", "/candidate/onboarding", "/employer/signup", "/salary"];
const RULES: { prefix: string; roles: Role[] }[] = [
  { prefix: "/candidate", roles: ["candidate"] },
  { prefix: "/jobs", roles: ["candidate"] },
  { prefix: "/learn", roles: ["candidate"] },
  { prefix: "/talent", roles: ["company", "owner"] },
  { prefix: "/resume", roles: ["company", "owner"] },
  { prefix: "/employer/hiring", roles: ["company", "owner"] },
  { prefix: "/employer", roles: ["company"] },
  { prefix: "/admin", roles: ["owner"] },
];

/** Demo access control: each portal only shows its own pages. */
export function RoleGate({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const { ready, role, logout, company, companyAccess } = useStore();
  const isPublic = path === "/" || PUBLIC.some((p) => path.startsWith(p));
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
      {role === "company" && companyAccess && companyAccess !== "active" && (
        <div className="mb-6 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">
          {companyAccess === "pending" ? (
            <><b>Your company account is awaiting approval.</b> You can browse and shortlist. Unlocking contacts, accepting applications and posting jobs open once our team verifies your GST details.</>
          ) : (
            <><b>Your {company?.subscription?.plan} ended on {company?.subscription?.end}.</b> Your history is safe. Renew to unlock contacts, accept applications and post jobs again.</>
          )}
        </div>
      )}
      {children}
    </>
  );
}
