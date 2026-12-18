"use client";
import { useState } from "react";
import { dutyGroupsFor } from "@/lib/dutyBank";
import { toPoints } from "@/lib/format";
import { cx } from "@/components/ui";

/** Tap ready-made duty points to add them to a job, or tap again to take them off.
 *  Works on the same "one point per line" text as PointsInput. */
export function DutyPicker({ title, value, onChange, max = 12 }: { title: string; value: string; onChange: (v: string) => void; max?: number }) {
  const { fit, more } = dutyGroupsFor(title);
  const [showMore, setShowMore] = useState(false);
  const groups = showMore ? [...fit, ...more] : fit;
  const [open, setOpen] = useState<string>(fit[0]?.id ?? "");
  const points = toPoints(value);
  const has = (p: string) => points.some((x) => x.toLowerCase() === p.toLowerCase());
  const full = points.length >= max;
  const toggle = (p: string) => {
    if (has(p)) onChange(points.filter((x) => x.toLowerCase() !== p.toLowerCase()).join("\n"));
    else if (!full) onChange([...points, p].join("\n"));
  };
  const group = groups.find((g) => g.id === open) ?? groups[0];
  return (
    <div className="rounded-2xl bg-amber-50/70 p-3 ring-1 ring-amber-200">
      <p className="text-sm font-semibold text-slate-900">✨ Tap the work you did</p>
      <p className="text-xs text-slate-600">Ready-made points for {title || "your role"}. Add numbers after (like &quot;for 40 parties&quot;) to stand out.</p>
      <div className="-mx-3 mt-3 flex gap-2 overflow-x-auto px-3 pb-1">
        {groups.map((g) => {
          const n = g.points.filter(has).length;
          return (
            <button key={g.id} type="button" onClick={() => setOpen(g.id)}
              className={cx("shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ring-1", g.id === group?.id ? "bg-slate-900 text-white ring-slate-900" : "bg-white text-slate-700 ring-slate-200")}>
              {g.icon} {g.label}{n > 0 && <span className="ml-1 press rounded-full bg-amber-400 [--press:#b45309] px-1.5 text-slate-950">{n}</span>}
            </button>
          );
        })}
        {!showMore && more.length > 0 && (
          <button type="button" onClick={() => setShowMore(true)} className="shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold text-amber-800 border border-dashed border-amber-400">+ More areas</button>
        )}
      </div>
      {group && (
        <ul className="mt-2 space-y-1.5">
          {group.points.map((p) => {
            const on = has(p);
            return (
              <li key={p}>
                <button type="button" onClick={() => toggle(p)} disabled={!on && full}
                  className={cx("flex w-full items-start gap-2 rounded-xl px-3 py-2 text-left text-sm ring-1 transition", on ? "bg-emerald-50 text-emerald-900 ring-emerald-300" : "bg-white text-slate-700 ring-slate-200 hover:ring-amber-400 disabled:opacity-40")}>
                  <span className={cx("mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold", on ? "bg-emerald-500 text-white" : "bg-amber-100 text-amber-800")}>{on ? "✓" : "+"}</span>
                  <span>{p}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {full && <p className="mt-2 text-xs text-slate-500">You have {max} points, the most for one job. Take one off to add another.</p>}
    </div>
  );
}
