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
  return <div className={cx("rise rounded-3xl border border-slate-200 bg-white p-5 shadow-[0_10px_28px_-18px_rgba(15,23,42,.45),0_1px_0_rgba(15,23,42,.04)] sm:p-6", className)}>{children}</div>;
}

export function Button({
  children, variant = "primary", className, ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost" | "gold" }) {
  const v = {
    primary: "press bg-gradient-to-b from-slate-700 to-slate-900 text-white [--press:#020617] hover:from-slate-600 disabled:from-slate-300 disabled:to-slate-300",
    secondary: "press bg-white text-slate-900 ring-1 ring-slate-300 [--press:#cbd5e1] hover:bg-slate-50 disabled:text-slate-400",
    ghost: "text-slate-700 hover:bg-slate-100",
    gold: "press bg-gradient-to-b from-amber-300 to-orange-500 text-slate-950 [--press:#c2410c] hover:from-amber-200 disabled:from-amber-200 disabled:to-amber-200",
  }[variant];
  return (
    <button {...rest} className={cx("inline-flex min-h-11 items-center justify-center rounded-full px-4 py-2 text-sm font-semibold transition sm:min-h-9 disabled:cursor-not-allowed", v, className)}>
      {children}
    </button>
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
        <span className="font-semibold text-slate-900">{value}/5</span>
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

/** Small pill that says how old a job post is; hover shows the exact date. */
export function PostedAgo({ date, className }: { date: string; className?: string }) {
  const d = daysSince(date);
  return (
    <span title={`Posted on ${fmtDate(date)}`} className={cx("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold", d <= 3 ? "bg-emerald-50 text-emerald-700" : d < 30 ? "bg-slate-100 text-slate-600" : "bg-amber-50 text-amber-700", className)}>
      🕒 {postedAgo(date)}
    </span>
  );
}
