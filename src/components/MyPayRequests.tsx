"use client";
import { useStore } from "@/lib/store";
import { fmtDate, inr } from "@/lib/format";
import { Card, cx } from "./ui";

/** Your UPI payments that are waiting for us to see the money (or were just confirmed). */
export function MyPayRequests() {
  const { db, openPayRequest } = useStore();
  const list = (db.payRequests ?? []).filter((r) => r.status !== "approved" || r.decidedAt);
  if (!db.upiPay && !list.some((r) => r.status === "submitted")) return null;
  if (list.length === 0) return null;
  return (
    <Card>
      <h2 className="text-lg font-bold">UPI payments</h2>
      <p className="text-sm text-slate-500">Each payment opens as soon as we see the money in our bank account, usually within a few working hours.</p>
      <ul className="mt-3 divide-y divide-slate-100 text-sm">
        {list.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
            <span className="min-w-0 flex-1">{r.description}<span className="block text-xs text-slate-500">{fmtDate(r.createdAt.slice(0, 10))}{r.utr ? ` · UTR ${r.utr}` : ""}{r.status === "rejected" && r.note ? ` · ${r.note}` : ""}</span></span>
            <b>{inr(r.amount)}</b>
            <span className={cx("rounded-full px-2 py-0.5 text-xs font-semibold",
              r.status === "approved" ? "bg-emerald-100 text-emerald-800" : r.status === "submitted" ? "bg-amber-100 text-amber-800" : r.status === "awaiting" ? "bg-slate-100 text-slate-700" : "bg-rose-100 text-rose-700")}>
              {r.status === "approved" ? "Received" : r.status === "submitted" ? "Being checked" : r.status === "awaiting" ? "UTR not given" : r.status === "failed" ? "Needs a look" : "Not found"}
            </span>
            {r.status === "awaiting" && <button className="text-xs font-semibold text-amber-700 underline" onClick={() => openPayRequest(r)}>Paid? Enter UTR / Pay</button>}
          </li>
        ))}
      </ul>
    </Card>
  );
}
