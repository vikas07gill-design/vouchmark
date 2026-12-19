"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { DOMAIN } from "@/lib/config";
import { useStore } from "@/lib/store";
import { Logo } from "./Nav";

export function Footer() {
  const { reset, role, db } = useStore();
  const path = usePathname();
  // Shared resume link: keep only the copyright and legal links.
  if (path.startsWith("/r/")) {
    return (
      <footer className="mt-16 border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 text-xs text-slate-500">
          <p>© 2026 {DOMAIN}</p>
          <p className="flex gap-3"><Link href="/privacy" className="hover:text-slate-800">Privacy Policy</Link><Link href="/terms" className="hover:text-slate-800">Terms of Use</Link></p>
        </div>
      </footer>
    );
  }
  return (
    <footer className="mt-24 border-t border-slate-200 bg-white">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-3">
          <Logo />
          <p className="text-sm text-slate-500">Jobs in every field. Verified candidates. Transparent salaries. Built for Indian job seekers and companies.</p>
        </div>
        <FooterCol title="Employers" links={[["/login?as=hire", "Employer login"], ["/about", "How it works"], ["/salary", "Salary Guide"]]} />
        <FooterCol title="Job seekers" links={[["/login", "Job seeker login"], ["/candidate/onboarding", "Create free profile"], ["/govt-jobs", "Government jobs"], ["/salary", "Check your market salary"]]} />
        <FooterCol title="Company" links={[["/contact", "Contact us"], ["/privacy", "Privacy Policy"], ["/terms", "Terms of Use"], ["/refund-policy", "Refund & Cancellation"]]} />
      </div>
      <div className="border-t border-slate-100">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 text-xs text-slate-500">
          <p>© 2026 {DOMAIN} · Jobs for everyone</p>
          <p className="flex items-center gap-3">
            {db.demoMode && <span className="rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-800">Demo · sample data</span>}
            {role === "owner" && db.demoMode && <button className="underline hover:text-slate-800" onClick={() => { if (window.confirm("Reset all demo data to the starting sample?")) reset(); }}>Reset demo data</button>}
          </p>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <p className="mb-3 text-sm font-semibold text-slate-900">{title}</p>
      <ul className="space-y-2 text-sm text-slate-500">
        {links.map(([h, l]) => <li key={h + l}><Link href={h} className="hover:text-slate-900">{l}</Link></li>)}
      </ul>
    </div>
  );
}
