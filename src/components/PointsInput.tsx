"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { toPoints } from "@/lib/format";

/** One input per point, like resume bullet points. Enter or "+ Add point" opens the next line.
 *  The value is stored as text with one point per line. */
export function PointsInput({ value, onChange, placeholder = "Write one point", max = 12 }: { value: string; onChange: (v: string) => void; placeholder?: string; max?: number }) {
  const [lines, setLines] = useState<string[]>(() => { const p = toPoints(value); return p.length ? p : [""]; });
  const refs = useRef<(HTMLTextAreaElement | null)[]>([]);
  // Grow each box to fit its text, so a long point is fully visible on a phone.
  const fit = (el: HTMLTextAreaElement | null) => { if (el) { el.style.height = "auto"; el.style.height = `${el.scrollHeight}px`; } };
  // Move the cursor to the new or previous line straight after it renders, before the next key press.
  const pending = useRef<number | null>(null);
  useLayoutEffect(() => { if (pending.current !== null) { refs.current[pending.current]?.focus(); pending.current = null; } });
  const focus = (i: number) => { pending.current = i; };
  // Points added from outside (the ready-made duty picker) replace what is shown.
  useEffect(() => {
    const now = toPoints(value).join("\n");
    setLines((cur) => (cur.map((s) => s.trim()).filter(Boolean).join("\n") === now ? cur : now ? now.split("\n") : [""]));
  }, [value]);
  const commit = (next: string[]) => { setLines(next); onChange(next.map((s) => s.trim()).filter(Boolean).join("\n")); };
  const add = (after: number) => {
    if (lines.length >= max) return;
    commit([...lines.slice(0, after + 1), "", ...lines.slice(after + 1)]);
    focus(after + 1);
  };
  const remove = (i: number) => {
    const next = lines.filter((_, k) => k !== i);
    commit(next.length ? next : [""]);
    focus(Math.max(0, i - 1));
  };
  return (
    <div className="space-y-2">
      <p className="text-xs font-semibold text-slate-500">Key work, one point per line</p>
      {lines.map((l, i) => (
        <div key={i} className="flex items-start gap-2">
          <span className="mt-4 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
          <textarea
            rows={1}
            ref={(el) => { refs.current[i] = el; fit(el); }}
            className="min-w-0 flex-1 resize-none overflow-hidden"
            placeholder={i === 0 ? placeholder : "Next point"}
            value={l}
            onChange={(e) => { fit(e.target); commit(lines.map((x, k) => (k === i ? e.target.value.replace(/\n/g, " ") : x))); }}
            onKeyDown={(e) => {
              if (e.key === "Enter") { e.preventDefault(); if (l.trim()) add(i); }
              else if (e.key === "Backspace" && !l && lines.length > 1) { e.preventDefault(); remove(i); }
            }}
          />
          {lines.length > 1 && <button type="button" aria-label="Remove point" onClick={() => remove(i)} className="mt-2 shrink-0 rounded-full px-2 text-lg leading-none text-slate-400 hover:text-red-600">×</button>}
        </div>
      ))}
      {lines.length < max && (
        <button type="button" onClick={() => add(lines.length - 1)} className="text-sm font-semibold text-amber-700 hover:underline">+ Add point</button>
      )}
    </div>
  );
}
