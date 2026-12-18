"use client";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import type { PayRequest } from "@/lib/types";
import { inr } from "@/lib/format";
import { Button, Card } from "./ui";

export const upiLink = (upi: { upiId: string; payee: string }, r: Pick<PayRequest, "amount" | "ref">) =>
  `upi://pay?pa=${encodeURIComponent(upi.upiId)}&pn=${encodeURIComponent(upi.payee)}&am=${r.amount.toFixed(2)}&cu=INR&tn=${r.ref}`;

/** Pay by UPI: scan the QR or open a UPI app, then type the UPI reference number (UTR). */
export function UpiPayDialog({ request: r, upi, resumed, onClose, onUtr }: {
  request: PayRequest;
  upi: { upiId: string; payee: string };
  /** Opened again for a payment that is still open: the customer may have paid already, so the UTR box comes first. */
  resumed?: boolean;
  onClose: () => void;
  onUtr: (utr: string) => Promise<string | undefined>;
}) {
  const [qr, setQr] = useState("");
  const [utr, setUtr] = useState(r.utr ?? "");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState("");
  const link = upiLink(upi, r);
  useEffect(() => { QRCode.toDataURL(link, { width: 240, margin: 1 }).then(setQr).catch(() => setQr("")); }, [link]);
  const copy = (t: string, what: string) => { navigator.clipboard?.writeText(t).then(() => { setCopied(what); setTimeout(() => setCopied(""), 1500); }).catch(() => undefined); };
  const send = async () => {
    setBusy(true); setMsg("");
    const err = await onUtr(utr);
    setBusy(false);
    if (err) setMsg(err);
  };
  const done = r.status === "submitted" || r.status === "approved";
  const [showQr, setShowQr] = useState(!resumed);
  const utrBox = (
    <div className={resumed ? "space-y-2 rounded-xl bg-amber-50 p-4 ring-1 ring-amber-200" : "space-y-2 border-t border-slate-100 pt-4"}>
      {resumed ? (
        <>
          <p className="text-sm font-bold">Already paid? Enter the UTR here</p>
          <p className="text-xs text-slate-600">Don&apos;t pay again. Open your UPI app&apos;s history, find the payment of {inr(r.amount)}, and copy its UPI reference number (UTR).</p>
        </>
      ) : (
        <>
          <label className="block text-sm font-semibold" htmlFor="utr">After paying, enter the UPI reference number (UTR)</label>
          <p className="text-xs text-slate-500">You&apos;ll find it on the payment&apos;s success screen or in the transaction details. It is usually 12 digits.</p>
        </>
      )}
      <div className="flex gap-2">
        <input id="utr" inputMode="numeric" autoComplete="off" placeholder="e.g. 412345678901" className="min-w-0 flex-1" value={utr} maxLength={30}
          onChange={(e) => { setUtr(e.target.value); setMsg(""); }} onKeyDown={(e) => { if (e.key === "Enter") send(); }} />
        <Button variant="gold" disabled={busy || utr.replace(/\W/g, "").length < 10} onClick={send}>I&apos;ve paid</Button>
      </div>
      {msg && <p className="text-sm text-rose-600">{msg}</p>}
      <p className="text-xs text-slate-500">Can&apos;t find the UTR? If you wrote <b>{r.ref}</b> in the payment note, we&apos;ll still match it from our bank statement. You can also email support@careerchinta.com with a screenshot.</p>
    </div>
  );
  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-900/50 p-4" onClick={onClose}>
      <Card className="w-full max-w-md">
        <div onClick={(e) => e.stopPropagation()} className="space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">{resumed && r.status === "awaiting" ? `Payment pending · ${inr(r.amount)}` : `Pay ${inr(r.amount)} by UPI`}</h2>
              <p className="text-xs text-slate-500">{r.description}</p>
            </div>
            <button aria-label="Close" onClick={onClose} className="rounded-full px-2 text-slate-500">✕</button>
          </div>

          {r.status === "approved" ? (
            <p className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900 ring-1 ring-emerald-200"><b>Payment received.</b> It is open now. Refresh the page if you don&apos;t see it yet.</p>
          ) : r.status === "submitted" ? (
            <div className="space-y-2 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900 ring-1 ring-emerald-200">
              <p><b>Thank you!</b> We&apos;ve noted your UPI reference <b>{r.utr}</b>.</p>
              <p>It opens as soon as we see the money in our bank account, usually within a few working hours. We&apos;ll email you when it&apos;s done.</p>
            </div>
          ) : (
            <>
              {resumed && (
                <>
                  <p className="text-sm text-slate-600">This payment is still open. If you already paid, you don&apos;t need to pay again.</p>
                  {utrBox}
                  <button className="text-sm font-semibold text-amber-700 underline" onClick={() => setShowQr(!showQr)}>{showQr ? "Hide payment details" : `Not paid yet? Pay ${inr(r.amount)} now`}</button>
                </>
              )}
              {showQr && (
                <>
                  <div className="flex flex-col items-center gap-2 rounded-xl bg-slate-50 p-4">
                    {qr ? <img src={qr} alt="UPI QR code" width={200} height={200} className="rounded-lg bg-white p-2" /> : <div className="h-[200px] w-[200px] animate-pulse rounded-lg bg-slate-200" />}
                    <p className="text-xs text-slate-500">Scan with any UPI app: Google Pay, PhonePe, Paytm, BHIM or your bank app</p>
                    <a href={link} className="press rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white sm:hidden">Open UPI app</a>
                  </div>
                  <ul className="space-y-1 text-sm">
                    <li className="flex justify-between gap-2"><span className="text-slate-500">UPI ID</span><button className="font-semibold underline decoration-dotted" onClick={() => copy(upi.upiId, "id")}>{upi.upiId} {copied === "id" ? "✓" : "⧉"}</button></li>
                    <li className="flex justify-between gap-2"><span className="text-slate-500">Name</span><b>{upi.payee}</b></li>
                    <li className="flex justify-between gap-2"><span className="text-slate-500">Amount</span><b>{inr(r.amount)}</b></li>
                    <li className="flex justify-between gap-2"><span className="text-slate-500">Note (please add)</span><button className="font-semibold underline decoration-dotted" onClick={() => copy(r.ref, "ref")}>{r.ref} {copied === "ref" ? "✓" : "⧉"}</button></li>
                  </ul>
                  <p className="text-xs text-slate-500">Pay exactly {inr(r.amount)}. If the app button doesn&apos;t work, send the money to the UPI ID above and write <b>{r.ref}</b> in the note.</p>
                </>
              )}
              {!resumed && utrBox}
            </>
          )}

          {done && <div className="flex justify-end"><Button onClick={onClose}>Close</Button></div>}
        </div>
      </Card>
    </div>
  );
}
