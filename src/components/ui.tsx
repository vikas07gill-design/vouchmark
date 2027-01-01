import type { BadgeTier, ProfileStatus } from "@/lib/types";
import { daysSince, fmtDate, postedAgo } from "@/lib/format";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

const tierStyle: Record<BadgeTier, string> = {
  Starting: "bg-sky-50 text-sky-800 ring-sky-200",
  Mid: "bg-violet-50 text-violet-800 ring-violet-200",
  Top: "bg-amber-50 text-amber-800 ring-amber-300",
};
export function TierBadge({ tier, size = "sm" }: { tier: BadgeTier; size?: "sm" | "lg" }) {
  return (
    <span className={cx("inline-flex items-center gap-1 rounded-full font-semibold ring-1", tierStyle[tier], size === "lg" ? "px-4 py-1.5 text-base" : "px-2.5 py-0.5 text-xs")}>
      <svg viewBox="0 0 20 20" className={size === "lg" ? "h-5 w-5" : "h-3.5 w-3.5"} fill="currentColor" aria-hidden>
        <path d="M10 1l2.4 2 3.1-.3.8 3 2.6 1.7-1.2 2.9 1.2 2.9-2.6 1.7-.8 3-3.1-.3L10 19l-2.4-2-3.1.3-.8-3L1.1 12.6 2.3 9.7 1.1 6.8l2.6-1.7.8-3 3.1.3z" />
      </svg>
      {tier} badge
    </span>
  );
}

export function StatusPill({ status }: { status: ProfileStatus }) {
  const style =
    status === "Tested"
      ? "bg-emerald-50 text-emerald-800 ring-emerald-200"
      : status === "Pending Review"
        ? "bg-orange-50 text-orange-800 ring-orange-200"
        : "bg-slate-100 text-slate-600 ring-slate-300";
  const label = status === "Tested" ? "✓ Tested & Verified" : status === "Pending Review" ? "Interview booked" : "Unverified / Untested";
  return <span className={cx("inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1", style)}>{label}</span>;
}

export function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cx("rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6", className)}>{children}</div>;
}

export function Button({
  children, variant = "primary", className, ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost" | "main" }) {
  const v = {
    primary: "bg-navy text-white hover:bg-navy-light disabled:bg-slate-300",
    secondary: "bg-white text-navy ring-1 ring-slate-300 hover:bg-slate-50 disabled:text-slate-400",
    ghost: "text-slate-700 hover:bg-slate-100",
    /** Gold: the one main action on a page (Apply, Post job, Pay). Everything else is navy or white. */
    main: "bg-brand text-navy hover:bg-brand-dark disabled:bg-slate-200 disabled:text-slate-500",
  }[variant];
  return (
    <button {...rest} className={cx("inline-flex min-h-11 items-center justify-center rounded-full px-4 py-2 text-sm font-semibold transition sm:min-h-9 disabled:cursor-not-allowed", v, className)}>
      {children}
    </button>
  );
}

/** Button look for the homepage and jobs page, for links and buttons: 48px tall on phones, 40px on job cards on a computer. */
export function actionClass(look: "gold" | "navy" | "white" | "done" = "navy", size: "card" | "page" = "card") {
  const v = {
    gold: "bg-brand text-navy hover:bg-brand-dark",
    navy: "bg-navy text-white hover:bg-navy-light",
    white: "bg-white text-navy ring-1 ring-slate-300 hover:bg-slate-50",
    done: "bg-emerald-100 text-emerald-800",
  }[look];
  return cx(
    "t-small inline-flex min-h-12 shrink-0 items-center justify-center whitespace-nowrap rounded-full px-6 font-semibold transition duration-150 active:scale-95 motion-reduce:transition-none motion-reduce:active:scale-100",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
    size === "card" && "sm:min-h-10 sm:px-4", v,
  );
}

export function SkillTag({ children, on = true }: { children: React.ReactNode; on?: boolean }) {
  return <span className={cx("rounded-md px-2 py-0.5 text-xs font-medium", on ? "bg-slate-100 text-slate-700" : "bg-slate-50 text-slate-400 line-through")}>{children}</span>;
}

export function ScoreBar({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="flex justify-between text-xs text-slate-600">
        <span>{label}</span>
        <span className="font-semibold text-navy">{value}/5</span>
      </div>
      <div className="mt-1 h-2 rounded-full bg-slate-100">
        <div className={cx("h-2 rounded-full", value >= 4 ? "bg-emerald-500" : value >= 3 ? "bg-amber-400" : "bg-rose-400")} style={{ width: `${value * 20}%` }} />
      </div>
    </div>
  );
}

export { PageHeader } from "./PageHeader";

export function Lock() {
  return (
    <svg viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor" aria-hidden>
      <path fillRule="evenodd" d="M10 1a4.5 4.5 0 00-4.5 4.5V8H5a2 2 0 00-2 2v7a2 2 0 002 2h10a2 2 0 002-2v-7a2 2 0 00-2-2h-.5V5.5A4.5 4.5 0 0010 1zm3 7V5.5a3 3 0 10-6 0V8h6z" clipRule="evenodd" />
    </svg>
  );
}

/** The soft gold light behind a dark panel. The panel needs "relative overflow-hidden". */
export function Glow() {
  return (
    <>
      <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full sm:h-96 sm:w-96 bg-amber-500/30 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-32 left-10 h-56 w-56 rounded-full sm:h-80 sm:w-80 bg-orange-600/20 blur-3xl" />
    </>
  );
}

/** Dark panel with a soft gold glow, for the top of a page. */
export function GlowPanel({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <section className={cx("relative overflow-hidden rounded-3xl bg-slate-950 px-5 text-white sm:rounded-[2rem] sm:px-12", className)}>
      <Glow />
      <div className="relative">{children}</div>
    </section>
  );
}

/** The gold part of a heading on a dark panel. */
export function GoldText({ children }: { children: React.ReactNode }) {
  return <span className="bg-gradient-to-r from-amber-300 to-orange-400 bg-clip-text text-transparent">{children}</span>;
}

/** Small pill that says how old a job post is; hover shows the exact date. */
export function PostedAgo({ date, className }: { date: string; className?: string }) {
  const d = daysSince(date);
  return (
    <span title={`Posted on ${fmtDate(date)}`} className={cx("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold", d <= 3 ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600", className)}>
      {postedAgo(date)}
    </span>
  );
}
