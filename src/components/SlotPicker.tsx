"use client";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { DAILY_INTERVIEW_CAP } from "@/lib/config";
import { Button, cx } from "./ui";

const TIMES = ["10:00", "11:00", "12:00", "15:00", "16:00", "17:00"];

function nextWorkdays(n: number) {
  const out: string[] = [];
  const d = new Date();
  while (out.length < n) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0) out.push(d.toISOString().slice(0, 10));
  }
  return out;
}

export function SlotPicker({ candidateId, onBooked }: { candidateId: string; onBooked?: () => void }) {
  const { slotsUsed, slotTaken, bookSlot } = useStore();
  const days = useMemo(() => nextWorkdays(6), []);
  const [day, setDay] = useState(days[0]);
  const [time, setTime] = useState("");
  const [err, setErr] = useState("");
  const full = slotsUsed(day) >= DAILY_INTERVIEW_CAP;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {days.map((d) => {
          const used = slotsUsed(d);
          const dt = new Date(d);
          return (
            <button key={d} onClick={() => { setDay(d); setTime(""); setErr(""); }}
              className={cx("rounded-lg p-2 text-center ring-1", d === day ? "bg-slate-900 text-white ring-slate-900" : "bg-white ring-slate-300 hover:bg-slate-50")}>
              <p className="text-xs">{dt.toLocaleDateString("en-IN", { weekday: "short" })}</p>
              <p className="font-semibold">{dt.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</p>
              <p className={cx("text-[11px]", used >= DAILY_INTERVIEW_CAP ? "text-rose-400" : d === day ? "text-slate-300" : "text-slate-500")}>
                {used >= DAILY_INTERVIEW_CAP ? "Full" : `${DAILY_INTERVIEW_CAP - used} left`}
              </p>
            </button>
          );
        })}
      </div>
      {full ? (
        <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">All {DAILY_INTERVIEW_CAP} interviews for this day are booked. Please pick another day.</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {TIMES.map((t) => {
            const taken = slotTaken(day, t);
            return (
              <button key={t} disabled={taken} onClick={() => setTime(t)}
                className={cx("rounded-lg px-3 py-1.5 text-sm ring-1", taken ? "cursor-not-allowed bg-slate-100 text-slate-400 line-through ring-slate-200" : t === time ? "bg-amber-400 font-semibold ring-amber-500" : "bg-white ring-slate-300 hover:bg-slate-50")}>
                {t}
              </button>
            );
          })}
        </div>
      )}
      {err && <p className="text-sm text-rose-600">{err}</p>}
      <Button disabled={!time || full} onClick={() => {
        const r = bookSlot(candidateId, day, time);
        if (!r.ok) setErr(r.reason ?? "Could not book."); else onBooked?.();
      }}>Confirm interview slot</Button>
      <p className="text-xs text-slate-500">Live observation interview, about 45 minutes on video. You&apos;ll share your screen and work through real GST, TDS, Tally/Busy and closing scenarios.</p>
    </div>
  );
}
