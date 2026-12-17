"use client";
import { useState } from "react";
import { inr } from "@/lib/format";
import { Button, Card, cx } from "./ui";

/** A purchase's price as the server will charge it (see /api/pay/quote). */
export type Quote = {
  charge: boolean;
  amount: number;
  description: string;
  listPrice: number;
  discount: number;
  couponCode?: string;
  tax?: { rate: number; inclusive: boolean; taxable: number; gst: number };
};

/**
 * Checkout for anything paid (plan, unlock, joining fee, course, live session):
 * a coupon box, the price with any discount and GST, then Pay.
 */
export function CheckoutDialog({ quote: q, upiOn, onApply, onRemove, onPay, onClose }: {
  quote: Quote;
  upiOn: boolean;
  onApply: (code: string) => Promise<string | undefined>;
  onRemove: () => void;
  onPay: () => Promise<string | undefined>;
  onClose: () => void;
}) {
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const apply = async () => {
    if (!code.trim() || busy) return;
    setBusy(true); setMsg("");
    const err = await onApply(code.trim().toUpperCase());
    setBusy(false);
    if (err) setMsg(err); else setCode("");
  };
  const pay = async () => {
    setBusy(true); setMsg("");
    const err = await onPay();
    setBusy(false);
    if (err) setMsg(err);
  };
  const t = q.tax;
  const free = q.amount === 0;
  const blocked = !free && !upiOn;
  const row = (label: React.ReactNode, value: string, cls = "") => (
    <div className={cx("flex justify-between gap-3 py-1", cls)}><span>{label}</span><span className="tabular-nums">{value}</span></div>
  );
  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-900/50 p-4" onClick={onClose}>
      <Card className="w-full max-w-md">
        <div onClick={(e) => e.stopPropagation()} className="space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">Checkout</h2>
              <p className="text-xs text-slate-500">{q.description}</p>
            </div>
            <button aria-label="Close" onClick={onClose} className="rounded-full px-2 text-slate-500">✕</button>
          </div>

          {q.couponCode ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900 ring-1 ring-emerald-200">
              <span>✓ Code <b>{q.couponCode}</b> applied. You save {inr(q.discount)}.</span>
              <button className="text-xs font-semibold underline" disabled={busy} onClick={() => { setMsg(""); onRemove(); }}>Remove</button>
            </div>
          ) : (
            <div className="flex gap-2">
              <input aria-label="Coupon code" placeholder="Coupon code" className="min-w-0 flex-1 uppercase placeholder:normal-case" value={code} maxLength={20}
                onChange={(e) => { setCode(e.target.value.toUpperCase()); setMsg(""); }} onKeyDown={(e) => { if (e.key === "Enter") apply(); }} />
              <Button variant="secondary" disabled={busy || !code.trim()} onClick={apply}>Apply</Button>
            </div>
          )}

          <div className="text-sm">
            {row("Price", inr(q.listPrice))}
            {q.couponCode && row(`Coupon ${q.couponCode}`, `− ${inr(q.discount)}`, "text-emerald-700")}
            {t && !t.inclusive && <>
              {q.couponCode && row("Taxable value", inr(t.taxable), "text-slate-500")}
              {row(`GST ${t.rate}%`, `+ ${inr(t.gst)}`)}
            </>}
            {row(<b>You pay</b>, inr(q.amount), "mt-1 border-t border-slate-200 pt-2 text-base font-bold")}
            {t?.inclusive && <p className="text-xs text-slate-500">Includes GST {t.rate}% of {inr(t.gst)}.</p>}
          </div>

          {blocked && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">Online payment is not open yet. Please write to support and we&apos;ll help you.</p>}
          {msg && <p className="text-sm text-rose-600">{msg}</p>}
          <Button variant="gold" className="w-full" disabled={busy || blocked} onClick={pay}>
            {free ? "Get it free" : upiOn ? `Pay ${inr(q.amount)} by UPI` : `Pay ${inr(q.amount)}`}
          </Button>
        </div>
      </Card>
    </div>
  );
}
