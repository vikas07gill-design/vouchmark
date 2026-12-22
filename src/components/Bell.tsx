"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { notificationsFor } from "@/lib/notify";
import { todayISO } from "@/lib/format";
import { cx } from "./ui";

const SYNC = "gf-seen-sync";
const read = (key: string): string[] => { try { const v = JSON.parse(localStorage.getItem(key) ?? "[]"); return Array.isArray(v) ? v : []; } catch { return []; } };

/** "Read" ids, remembered on this device and shared by every bell on the page (desktop + phone header). */
function useSeen(key: string) {
  const [seen, setSeen] = useState<string[]>([]);
  useEffect(() => {
    const load = () => setSeen(read(key));
    load();
    const onStorage = (e: StorageEvent) => { if (e.key === key) load(); };
    const onSync = (e: Event) => { if ((e as CustomEvent<string>).detail === key) load(); };
    window.addEventListener("storage", onStorage);
    window.addEventListener(SYNC, onSync);
    return () => { window.removeEventListener("storage", onStorage); window.removeEventListener(SYNC, onSync); };
  }, [key]);
  const add = useCallback((ids: string[], keep: string[]) => {
    // Keep only ids that still exist (plus the new ones) so the list never grows forever.
    const next = [...new Set([...read(key).filter((id) => keep.includes(id)), ...ids])];
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* storage blocked: still clear for this visit */ }
    setSeen(next);
    window.dispatchEvent(new CustomEvent(SYNC, { detail: key }));
  }, [key]);
  return [seen, add] as const;
}

/** Bell icon with unread alerts. Read alerts leave the list (they can be shown again with "Show read"). */
export function Bell() {
  const { db, ready } = useStore();
  const [open, setOpen] = useState(false);
  const [showRead, setShowRead] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const path = usePathname();
  const key = `gf-seen-${db.session?.role}-${db.session?.id ?? ""}`;
  const [seen, addSeen] = useSeen(key);
  const notes = useMemo(() => (ready ? notificationsFor(db, todayISO()) : []), [db, ready]);

  // Close when the page changes, on a click outside, or on Escape.
  useEffect(() => { setOpen(false); }, [path]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent | TouchEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("touchstart", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);

  // The login page never shows alerts, even when this browser is still logged in.
  if (!db.session?.role || path === "/login") return null;
  const allIds = notes.map((n) => n.id);
  const unread = notes.filter((n) => !seen.includes(n.id));
  const readNotes = notes.filter((n) => seen.includes(n.id));
  const shown = showRead ? notes : unread;
  const markAll = () => { addSeen(allIds, allIds); setShowRead(false); };

  return (
    <div className="relative" ref={box}>
      <button aria-label="Notifications" onClick={() => { setOpen(!open); setShowRead(false); }} className="relative rounded-full p-2 ring-1 ring-slate-200 hover:bg-slate-50">
        <svg viewBox="0 0 20 20" className="h-5 w-5" fill="currentColor"><path d="M10 2a5 5 0 00-5 5v3l-1.5 3h13L15 10V7a5 5 0 00-5-5zm0 16a2.5 2.5 0 002.45-2h-4.9A2.5 2.5 0 0010 18z" /></svg>
        {unread.length > 0 && <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-rose-600 px-1 text-[11px] font-bold text-white">{unread.length}</span>}
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-80 max-w-[90vw] rounded-2xl bg-white p-2 shadow-xl ring-1 ring-slate-200">
          <div className="flex items-center justify-between px-2 py-1">
            <p className="text-sm font-bold">Notifications</p>
            {unread.length > 0 && <button onClick={markAll} className="text-xs font-semibold text-amber-700">Mark all read</button>}
          </div>
          {shown.length === 0 && <p className="px-2 py-4 text-sm text-slate-500">You&apos;re all caught up.</p>}
          <ul className="max-h-96 overflow-y-auto">
            {shown.map((n) => {
              const isRead = seen.includes(n.id);
              return (
                <li key={n.id}>
                  <Link href={n.href} onClick={() => { addSeen([n.id], allIds); setOpen(false); }}
                    className={cx("block rounded-xl px-2 py-2 text-sm hover:bg-slate-50", isRead ? "text-slate-500" : "bg-amber-50/60")}>
                    <span className="flex items-start gap-2">
                      <span className={cx("mt-1.5 h-2 w-2 shrink-0 rounded-full", isRead ? "bg-slate-200" : n.urgent ? "bg-rose-500" : "bg-amber-400")} />
                      <span>{n.text}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          {readNotes.length > 0 && (
            <button onClick={() => setShowRead(!showRead)} className="w-full px-2 pt-1 text-left text-xs font-semibold text-slate-500 hover:text-slate-700">
              {showRead ? "Hide read" : `Show read (${readNotes.length})`}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
