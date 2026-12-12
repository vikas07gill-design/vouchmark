"use client";
import { BRAND, DOMAIN } from "@/lib/config";
import { useStore } from "@/lib/store";

export function Footer() {
  const { reset } = useStore();
  return (
    <footer className="mt-20 border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-sm text-slate-500">
        <p>© 2026 {BRAND} · {DOMAIN} · Chapter 1: Accounting &amp; Finance</p>
        <p className="flex items-center gap-3">
          <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">Demo mode · sample data</span>
          <button className="underline hover:text-slate-800" onClick={() => { if (window.confirm("Reset all demo data to the starting sample?")) reset(); }}>
            Reset demo data
          </button>
        </p>
      </div>
    </footer>
  );
}
