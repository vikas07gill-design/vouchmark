"use client";
// Shared page pieces: dark summary card, shortcut tiles, foldable cards, number tiles.
import Link from "next/link";
import { cx } from "./ui";

/** The dark summary card at the top of a portal page. */
export function HeroCard({ children }: { children: React.ReactNode }) {
  return <section className="rounded-2xl bg-[#111827] p-5 text-white sm:p-8">{children}</section>;
}

/** Round progress ring for profile strength. */
export function Ring({ pct, label, sub = "profile" }: { pct: number; label?: string; sub?: string }) {
  return (
    <div className="relative grid h-16 w-16 shrink-0 place-items-center rounded-full"
      style={{ background: `conic-gradient(#fbbf24 0% ${pct}%, rgba(255,255,255,.1) ${pct}% 100%)` }} title={sub}>
      <div className="grid h-12 w-12 place-items-center rounded-full bg-slate-900 text-center leading-none">
        <span className="text-sm font-extrabold">{label ?? `${pct}%`}<span className="block text-[9px] font-medium text-slate-400">{sub}</span></span>
      </div>
    </div>
  );
}

export type TileIcon = "jobs" | "chat" | "folder" | "link" | "check" | "resume" | "search" | "plus" | "star" | "card";
const TILE_ICONS: Record<TileIcon, string> = {
  jobs: "M3 7h14v9H3zM7 7V5h6v2",
  chat: "M3 4h14v9H9l-4 3v-3H3z",
  folder: "M3 5h5l2 2h7v9H3z",
  link: "M8 12l4-4M7 9l-2 2a2.8 2.8 0 004 4l2-2M13 11l2-2a2.8 2.8 0 00-4-4L9 7",
  check: "M4 10l4 4 8-8",
  resume: "M6 3h6l3 3v11H5V3zM8 10h5M8 13h5",
  search: "M9 4a5 5 0 110 10A5 5 0 019 4zm4 9l4 4",
  plus: "M10 4v12M4 10h12",
  star: "M10 3l2 5h5l-4 3 2 5-5-3-5 3 2-5-4-3h5z",
  card: "M3 5h14v10H3zM3 8.5h14",
};

/** A shortcut tile. */
export function Tile({ href, onClick, icon, n, label }: { href?: string; onClick?: () => void; icon: TileIcon; n?: number; label: string }) {
  const body = (
    <>
      <span className="relative">
        <svg viewBox="0 0 20 20" className="h-6 w-6 text-slate-700" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={TILE_ICONS[icon]} /></svg>
        {n !== undefined && n > 0 && <span className="absolute -right-3 -top-2 grid h-5 min-w-5 place-items-center rounded-full bg-amber-400 px-1 text-[10px] font-bold text-slate-950">{n}</span>}
      </span>
      <span className="mt-2 text-center text-[11px] font-semibold leading-tight text-slate-700 sm:text-xs">{label}</span>
    </>
  );
  const cls = "flex min-h-20 flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-2 hover:border-slate-400";
  return href ? <Link href={href} className={cls}>{body}</Link> : <button onClick={onClick} className={cls}>{body}</button>;
}

/** Card that opens and closes; the note shows the key fact while closed. */
export function Fold({ title, note, open, id, children }: { title: string; note?: string; open?: boolean; id?: string; children: React.ReactNode }) {
  return (
    <details id={id} open={open} className="fold group scroll-mt-24 rounded-2xl bg-white ring-1 ring-slate-200">
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-5 py-3 [&::-webkit-details-marker]:hidden">
        <h2 className="flex-1 text-base font-bold sm:text-lg">{title}</h2>
        {note && <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">{note}</span>}
        <span className="shrink-0 text-slate-400 transition-transform group-open:rotate-180">▾</span>
      </summary>
      <div className="px-5 pb-5">{children}</div>
    </details>
  );
}

/** A white number tile (KPIs on light pages). */
export function StatTile({ n, l, warn, href }: { n: React.ReactNode; l: string; warn?: boolean; href?: string }) {
  const cls = cx("block rounded-2xl p-4 ring-1", warn ? "bg-rose-50 ring-rose-200" : "bg-white ring-slate-200");
  const body = (<><p className={cx("text-2xl font-extrabold", warn && "text-rose-700")}>{n}</p><p className="text-xs text-slate-500">{l}</p></>);
  return href ? <Link href={href} className={cls}>{body}</Link> : <div className={cls}>{body}</div>;
}

/** A number tile for dark hero cards. */
export function GlassStat({ n, l, warn }: { n: React.ReactNode; l: string; warn?: boolean }) {
  return (
    <div className={cx("rounded-2xl p-3 ring-1 sm:p-4", warn ? "bg-rose-500/15 ring-rose-400/40" : "bg-white/[.06] ring-white/10")}>
      <p className="text-lg font-extrabold sm:text-2xl">{n}</p>
      <p className="text-[11px] leading-tight text-slate-300 sm:text-xs">{l}</p>
    </div>
  );
}

/** "Do this next": one clear step with one orange button. */
export function DoNext({ text, cta, href }: { text: string; cta: string; href: string }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl bg-amber-50 p-4 ring-1 ring-amber-200 sm:p-5">
      <div className="min-w-0">
        <p className="text-xs font-bold uppercase tracking-wider text-orange-700">Do this next</p>
        <p className="mt-0.5 text-sm font-bold text-slate-900 sm:text-lg">{text}</p>
      </div>
      <Link href={href} className="inline-flex min-h-11 shrink-0 items-center rounded-full bg-amber-400 hover:bg-amber-300 px-5 text-sm font-bold text-slate-950">{cta} →</Link>
    </div>
  );
}
