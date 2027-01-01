"use client";
import { useEffect, useState } from "react";
import { AREA, NCR_CITIES } from "@/lib/focus";
import { cx } from "./ui";

/** Search box shared by the homepage and the jobs page. Works without JavaScript. */
export function JobSearch({ q = "", city = "" }: { q?: string; city?: string }) {
  const [busy, setBusy] = useState(false);
  // Coming back with the browser's Back button can show the old page as it was left.
  useEffect(() => {
    const again = () => setBusy(false);
    window.addEventListener("pageshow", again);
    return () => window.removeEventListener("pageshow", again);
  }, []);
  return (
    <form action="/jobs" onSubmit={() => setBusy(true)} className="flex flex-col gap-2 rounded-2xl bg-white p-2 ring-1 ring-slate-300 sm:flex-row">
      <input name="q" defaultValue={q} aria-label="Job title or skill" placeholder="Job title or skill, e.g. GST" className="h-12 min-w-0 flex-1 !border-0 !px-4 !text-base text-navy" />
      <select name="city" defaultValue={city} aria-label="City" className="h-12 !border-0 !px-4 !text-base text-navy sm:w-48">
        <option value="">All {AREA}</option>
        {NCR_CITIES.map((c) => <option key={c}>{c}</option>)}
      </select>
      <button aria-busy={busy} className={cx("t-body h-12 rounded-xl bg-brand px-6 font-semibold text-navy transition duration-150 hover:bg-brand-dark active:scale-95 motion-reduce:transition-none motion-reduce:active:scale-100 sm:w-36", busy && "bg-brand-dark")}>
        {busy ? "Searching…" : "Search jobs"}
      </button>
    </form>
  );
}
