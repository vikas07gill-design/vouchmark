"use client";
import { cx } from "@/components/ui";
import type { Candidate, Requirement } from "@/lib/types";

const LOGO_COLORS = ["bg-emerald-500", "bg-sky-500", "bg-violet-500", "bg-rose-500", "bg-amber-500", "bg-teal-500", "bg-indigo-500", "bg-orange-500"];

/** A company "logo": coloured tile with the company's initials (companies don't upload logos yet). */
export function CompanyLogo({ name, size = "md" }: { name: string; size?: "md" | "lg" }) {
  const words = name.replace(/[^A-Za-z0-9 &]/g, " ").split(/\s+/).filter((w) => w && w !== "&");
  const initials = ((words[0]?.[0] ?? "?") + (words[1]?.[0] ?? "")).toUpperCase();
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return (
    <span aria-hidden className={cx("flex shrink-0 items-center justify-center rounded-2xl font-bold text-white shadow-inner", LOGO_COLORS[h % LOGO_COLORS.length],
      size === "lg" ? "h-16 w-16 text-xl" : "h-12 w-12 text-base")}>{initials}</span>
  );
}

/** Heart button that saves a job to the job seeker's list. */
export function SaveHeart({ on, onToggle, className }: { on: boolean; onToggle: () => void; className?: string }) {
  return (
    <button type="button" onClick={(e) => { e.preventDefault(); e.stopPropagation(); onToggle(); }} aria-pressed={on}
      aria-label={on ? "Remove from saved jobs" : "Save job"} title={on ? "Saved" : "Save job"}
      className={cx("flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xl transition hover:bg-slate-100", on ? "text-rose-500" : "text-slate-400", className)}>
      {on ? "♥" : "♡"}
    </button>
  );
}

/** Skill match between a job post and the job seeker (0-100). */
export function matchScore(r: Requirement, me: Candidate) {
  const hit = r.skills.filter((s) => me.skills.includes(s)).length;
  return Math.round((hit / Math.max(1, r.skills.length)) * 100);
}

export function matchTone(score: number) {
  return score >= 80 ? "bg-emerald-100 text-emerald-800" : score >= 50 ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-600";
}
