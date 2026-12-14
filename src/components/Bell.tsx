"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { notificationsFor } from "@/lib/notify";
import { todayISO } from "@/lib/format";
import { cx } from "./ui";

/** Bell icon with unread alerts. "Read" is remembered on this device. */
export function Bell() {
  const { db, ready } = useStore();
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState<string[]>([]);
  const key = `gf-seen-${db.session?.role}-${db.session?.id ?? ""}`;
  useEffect(() => { try { setSeen(JSON.parse(localStorage.getItem(key) ?? "[]")); } catch { setSeen([]); } }, [key]);
  const notes = useMemo(() => (ready ? notificationsFor(db, todayISO()) : []), [db, ready]);
  if (!db.session?.role) return null;
  const unread = notes.filter((n) => !seen.includes(n.id));
  const markAll = () => { const ids = notes.map((n) => n.id); setSeen(ids); localStorage.setItem(key, JSON.stringify(ids)); };
  return (
    <div className="relative">
      <button aria-label="Notifications" onClick={() => setOpen(!open)} className="relative rounded-full p-2 ring-1 ring-slate-200 hover:bg-slate-50">
        <svg viewBox="0 0 20 20" className="h-5 w-5" fill="currentColor"><path d="M10 2a5 5 0 00-5 5v3l-1.5 3h13L15 10V7a5 5 0 00-5-5zm0 16a2.5 2.5 0 002.45-2h-4.9A2.5 2.5 0 0010 18z" /></svg>
        {unread.length > 0 && <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-rose-600 px-1 text-[11px] font-bold text-white">{unread.length}</span>}
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-80 max-w-[90vw] rounded-2xl bg-white p-2 shadow-xl ring-1 ring-slate-200">
          <div className="flex items-center justify-between px-2 py-1">
            <p className="text-sm font-bold">Notifications</p>
            {unread.length > 0 && <button onClick={markAll} className="text-xs font-semibold text-amber-700">Mark all read</button>}
          </div>
          {notes.length === 0 && <p className="px-2 py-4 text-sm text-slate-500">You&apos;re all caught up.</p>}
          <ul className="max-h-96 overflow-y-auto">
            {notes.map((n) => (
              <li key={n.id}>
                <Link href={n.href} onClick={() => { setOpen(false); const ids = [...new Set([...seen, n.id])]; setSeen(ids); localStorage.setItem(key, JSON.stringify(ids)); }}
                  className={cx("block rounded-xl px-2 py-2 text-sm hover:bg-slate-50", !seen.includes(n.id) && "bg-amber-50/60")}>
                  <span className="flex items-start gap-2">
                    <span className={cx("mt-1.5 h-2 w-2 shrink-0 rounded-full", n.urgent ? "bg-rose-500" : seen.includes(n.id) ? "bg-slate-200" : "bg-amber-400")} />
                    <span>{n.text}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
