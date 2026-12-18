"use client";
// Shared "depth" pieces: the 3D look used across the site (tilting hero card,
// pressable tiles, foldable cards, stat tiles).
import Link from "next/link";
import { useState } from "react";
import { cx } from "./ui";

/** Profile card with depth: tilts toward the finger/mouse, floats gently, glossy light. */
export function TiltCard({ children }: { children: React.ReactNode }) {
  const [t, setT] = useState({ x: 0, y: 0 });
  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setT({ x: ((e.clientY - r.top) / r.height - 0.5) * -8, y: ((e.clientX - r.left) / r.width - 0.5) * 10 });
  };
  return (
    <div className="[perspective:1200px]">
      <section onPointerMove={move} onPointerLeave={() => setT({ x: 0, y: 0 })}
        style={{ transform: `rotateX(${t.x}deg) rotateY(${t.y}deg)` }}
        className="float3d relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950 p-5 text-white shadow-[0_30px_60px_-25px_rgba(15,23,42,.9),0_12px_24px_-12px_rgba(249,115,22,.35),inset_0_1px_0_rgba(255,255,255,.12)] transition-transform duration-200 ease-out sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-amber-500/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-10 h-56 w-56 rounded-full bg-orange-600/20 blur-3xl" />
        <div className="shine pointer-events-none absolute inset-0" />
        <div className="relative">{children}</div>
      </section>
    </div>
  );
}

/** Round progress ring for profile strength. */
export function Ring({ pct, label, sub = "profile" }: { pct: number; label?: string; sub?: string }) {
  return (
    <div className="relative grid h-16 w-16 shrink-0 place-items-center rounded-full shadow-[0_6px_16px_-4px_rgba(0,0,0,.6)]"
      style={{ background: `conic-gradient(#fbbf24 0%, #f97316 ${pct}%, rgba(255,255,255,.1) ${pct}% 100%)` }} title={sub}>
      <div className="grid h-12 w-12 place-items-center rounded-full bg-slate-900 text-center leading-none">
        <span className="text-sm font-extrabold">{label ?? `${pct}%`}<span className="block text-[9px] font-medium text-slate-400">{sub}</span></span>
      </div>
    </div>
  );
}

/** A raised, pressable shortcut tile. */
export function Tile({ href, onClick, icon, n, label, tone }: { href?: string; onClick?: () => void; icon: string; n?: number; label: string; tone: string }) {
  const body = (
    <>
      <span className={cx("relative grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-b text-xl shadow-[0_6px_14px_-4px_rgba(15,23,42,.45),inset_0_2px_0_rgba(255,255,255,.45)]", tone)}>
        {icon}
        {n !== undefined && n > 0 && <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center press rounded-full bg-slate-900 px-1 text-[10px] font-bold text-white ring-2 ring-white">{n}</span>}
      </span>
      <span className="mt-2 text-center text-[11px] font-semibold leading-tight text-slate-700 sm:text-xs">{label}</span>
    </>
  );
  const cls = "tile3d rise flex min-h-24 flex-col items-center justify-center rounded-2xl bg-white p-2 ring-1 ring-slate-200";
  return href ? <Link href={href} className={cls}>{body}</Link> : <button onClick={onClick} className={cls}>{body}</button>;
}

/** Card that opens and closes; the note shows the key fact while closed. */
export function Fold({ title, note, open, id, children }: { title: string; note?: string; open?: boolean; id?: string; children: React.ReactNode }) {
  return (
    <details id={id} open={open} className="fold rise group scroll-mt-24 rounded-3xl bg-white shadow-[0_8px_24px_-16px_rgba(15,23,42,.35)] ring-1 ring-slate-200">
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-5 py-3 [&::-webkit-details-marker]:hidden">
        <h2 className="flex-1 text-base font-bold sm:text-lg">{title}</h2>
        {note && <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">{note}</span>}
        <span className="shrink-0 text-slate-400 transition-transform group-open:rotate-180">▾</span>
      </summary>
      <div className="px-5 pb-5">{children}</div>
    </details>
  );
}

/** A raised white number tile (KPIs on light pages). */
export function StatTile({ n, l, warn, href }: { n: React.ReactNode; l: string; warn?: boolean; href?: string }) {
  const cls = cx("tile3d rise block rounded-2xl p-4 ring-1", warn ? "bg-rose-50 ring-rose-200" : "bg-white ring-slate-200");
  const body = (<><p className={cx("text-2xl font-extrabold", warn && "text-rose-700")}>{n}</p><p className="text-xs text-slate-500">{l}</p></>);
  return href ? <Link href={href} className={cls}>{body}</Link> : <div className={cls}>{body}</div>;
}

/** A glass number tile for dark hero cards. */
export function GlassStat({ n, l, warn }: { n: React.ReactNode; l: string; warn?: boolean }) {
  return (
    <div className={cx("rounded-2xl p-3 shadow-[inset_0_1px_0_rgba(255,255,255,.08)] ring-1 sm:p-4", warn ? "bg-rose-500/15 ring-rose-400/40" : "bg-white/[.06] ring-white/10")}>
      <p className="text-lg font-extrabold sm:text-2xl">{n}</p>
      <p className="text-[11px] leading-tight text-slate-300 sm:text-xs">{l}</p>
    </div>
  );
}

/** "Do this next": one clear step with one orange button. */
export function DoNext({ text, cta, href }: { text: string; cta: string; href: string }) {
  return (
    <div className="rise flex items-center justify-between gap-3 rounded-3xl bg-gradient-to-br from-amber-50 to-orange-100 p-4 shadow-[0_10px_30px_-12px_rgba(249,115,22,.45)] ring-1 ring-orange-200 sm:p-5">
      <div className="min-w-0">
        <p className="text-xs font-bold uppercase tracking-wider text-orange-700">Do this next</p>
        <p className="mt-0.5 text-sm font-bold text-slate-900 sm:text-lg">{text}</p>
      </div>
      <Link href={href} className="btn3d inline-flex min-h-11 shrink-0 items-center rounded-full bg-gradient-to-b from-amber-300 to-orange-500 px-5 text-sm font-bold text-slate-950">{cta} →</Link>
    </div>
  );
}
