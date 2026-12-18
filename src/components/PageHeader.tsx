"use client";
import { useState } from "react";

/**
 * Page title + one short line. On phones a long explanation is cut to one line
 * with "How it works" to open it, so the page's real content shows first.
 */
export function PageHeader({ eyebrow, title, sub }: { eyebrow?: string; title: string; sub?: string }) {
  const [open, setOpen] = useState(false);
  const long = (sub?.length ?? 0) > 70;
  return (
    <div className="mb-5 sm:mb-8">
      {eyebrow && <p className="hidden text-xs font-semibold uppercase tracking-wider text-amber-600 sm:block">{eyebrow}</p>}
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:mt-1 sm:text-3xl">{title}</h1>
      {sub && (
        <>
          <p className={`mt-1.5 max-w-3xl text-sm text-slate-600 sm:mt-2 sm:text-base ${long && !open ? "line-clamp-1 sm:line-clamp-none" : ""}`}>{sub}</p>
          {long && (
            <button onClick={() => setOpen(!open)} className="mt-1 py-1 text-sm font-semibold text-orange-600 sm:hidden">
              {open ? "Show less" : "How it works ›"}
            </button>
          )}
        </>
      )}
    </div>
  );
}
