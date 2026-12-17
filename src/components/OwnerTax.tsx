"use client";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { DEFAULT_TAX, GSTIN_RE, withTax, type TaxSetting } from "@/lib/config";
import { inr } from "@/lib/format";
import { Button, Card, cx } from "./ui";

// Owner: GST. Off until the business is registered. Once on, every new invoice charges GST;
// invoices already made keep the GST they were made with.
export function OwnerTax() {
  const { db, setTax } = useStore();
  const saved = db.taxSetting ?? DEFAULT_TAX;
  const [f, setF] = useState<TaxSetting>(saved);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const save = async (next: TaxSetting, done: string) => {
    setBusy(true); setMsg("");
    const err = await setTax(next);
    setBusy(false);
    if (err) setMsg(err); else { setF(next); setMsg(done); }
  };
  const gstinOk = !f.gstin || GSTIN_RE.test(f.gstin);
  const chip = (on: boolean) => cx("px-3 py-1.5 text-sm font-semibold", on ? "bg-slate-900 text-white" : "bg-white text-slate-700 hover:bg-slate-50");
  const mode = (k: "company" | "candidate") => (
    <div className="flex w-fit overflow-hidden rounded-full ring-1 ring-slate-300">
      <button className={chip(f[k] === "exclusive")} onClick={() => setF({ ...f, [k]: "exclusive" })}>Exclusive (GST on top)</button>
      <button className={chip(f[k] === "inclusive")} onClick={() => setF({ ...f, [k]: "inclusive" })}>Inclusive (GST inside price)</button>
    </div>
  );
  const ex = (price: number, k: "company" | "candidate") => {
    const t = withTax(price, { rate: f.rate || 0, inclusive: f[k] === "inclusive", gstin: "", legalName: "", address: "" });
    return f[k] === "inclusive" ? `${inr(price)} → pays ${inr(t.total)} (GST ${inr(t.tax?.gst ?? 0)} inside)` : `${inr(price)} → pays ${inr(t.total)} (${inr(price)} + GST ${inr(t.tax?.gst ?? 0)})`;
  };
  const field = (k: "gstin" | "legalName" | "address", label: string, ph: string) => (
    <label className="block text-sm"><span className="font-semibold">{label}</span>
      <input className={cx("mt-1 w-full", k === "gstin" && "uppercase")} placeholder={ph} maxLength={k === "gstin" ? 15 : 300} value={f[k]}
        onChange={(e) => { setF({ ...f, [k]: k === "gstin" ? e.target.value.toUpperCase().replace(/\s/g, "") : e.target.value }); setMsg(""); }} /></label>
  );
  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">GST</h2>
          <p className="text-sm text-slate-500">
            {saved.on ? <>GST is <b className="text-emerald-700">on</b> at {saved.rate}%. New invoices are tax invoices with GSTIN {saved.gstin}.</>
              : <>GST is <b>off</b>: no GST is charged and invoices say &quot;Invoice&quot;. Fill this in once you are registered, then switch it on.</>}
          </p>
        </div>
        {saved.on
          ? <Button variant="secondary" disabled={busy} onClick={() => { if (window.confirm("Switch GST off? New invoices will have no GST. Old invoices stay as they are.")) save({ ...f, on: false }, "GST switched off."); }}>Switch GST off</Button>
          : <Button variant="gold" disabled={busy || !f.gstin || !gstinOk || !f.legalName || !f.address} onClick={() => { if (window.confirm(`Switch GST on at ${f.rate}%? Every new purchase and invoice will include GST from now on.`)) save({ ...f, on: true }, "GST switched on."); }}>Switch GST on</Button>}
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {field("gstin", "GSTIN", "e.g. 07ABCDE1234F1Z5")}
        {field("legalName", "Legal name (as on GST certificate)", "e.g. CareerChinta Services")}
        <div className="sm:col-span-2">{field("address", "Registered address with PIN", "Shown on every tax invoice")}</div>
        <label className="block text-sm"><span className="font-semibold">GST rate (%)</span>
          <input type="number" min={1} max={28} step="0.01" className="mt-1 w-28" value={f.rate} onChange={(e) => setF({ ...f, rate: Number(e.target.value) })} /></label>
      </div>
      {!gstinOk && <p className="mt-2 text-sm text-rose-600">This GSTIN doesn&apos;t look right. It has 15 characters, like 07ABCDE1234F1Z5.</p>}
      <div className="mt-4 space-y-3 text-sm">
        <div><p className="font-semibold">Companies (plan, unlocks, joining fee)</p>{mode("company")}<p className="mt-1 text-xs text-slate-500">Example: {ex(1000, "company")}</p></div>
        <div><p className="font-semibold">Job seekers (courses, live sessions)</p>{mode("candidate")}<p className="mt-1 text-xs text-slate-500">Example: {ex(999, "candidate")}</p></div>
        <p className="text-xs text-slate-500">Coupon discounts come off before GST. Totals are rounded to whole rupees. A company in another state gets IGST; same state and job seekers get CGST + SGST.</p>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button disabled={busy || !gstinOk} onClick={() => save(f, "Saved.")}>Save</Button>
        {msg && <span className={cx("text-sm", /Saved|switched/.test(msg) ? "text-emerald-700" : "text-rose-600")}>{msg}</span>}
      </div>
    </Card>
  );
}
