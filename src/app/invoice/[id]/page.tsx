"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useStore } from "@/lib/store";
import { BRAND, DOMAIN, GST_RATE, SELLER, gstRegistered } from "@/lib/config";
import { fmtDate, inr } from "@/lib/format";
import { Button, Card } from "@/components/ui";

// Printable tax invoice for one payment. Use the browser's "Save as PDF" to download.
export default function Invoice() {
  const { id } = useParams<{ id: string }>();
  const { ready, db } = useStore();
  if (!ready) return null;
  const p = db.payments.find((x) => x.id === id);
  const co = p && db.companies.find((c) => c.id === p.companyId);
  if (!p || !co) return <Card className="text-center text-slate-500">Invoice not found.</Card>;
  const gstOn = gstRegistered();
  const taxable = gstOn ? Math.round((p.amount * 100) / (100 + GST_RATE)) : p.amount;
  const gst = p.amount - taxable;
  const interstate = !!SELLER.state && !co.gst.startsWith(SELLER.state);
  const desc = p.note.toLowerCase().startsWith(p.kind.toLowerCase().split(" ")[0]) ? p.note : `${p.kind}: ${p.note}`;
  const disc = !!p.couponCode && !!p.discount && !!p.listPrice;
  const no = `INV-${(p.raisedAt || "").slice(0, 7).replace("-", "")}-${p.id.toUpperCase().slice(-6)}`;
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="no-print flex justify-between">
        <Link href={db.session?.role === "owner" ? "/admin" : "/employer/billing-and-unlocks"} className="text-sm text-slate-500">← Back</Link>
        <Button onClick={() => window.print()}>Download / print</Button>
      </div>
      <Card className="space-y-6 p-10">
        <div className="flex flex-wrap justify-between gap-4">
          <div>
            <p className="text-2xl font-extrabold">{SELLER.legalName || BRAND}</p>
            <p className="text-sm text-slate-500">{SELLER.address || DOMAIN}</p>
            {gstOn && <p className="text-sm text-slate-500">GSTIN: {SELLER.gstin}</p>}
          </div>
          <div className="text-right text-sm">
            <p className="text-lg font-bold">{gstOn ? "Tax invoice" : "Invoice"}</p>
            <p>No. <b>{no}</b></p>
            <p>Date: {fmtDate(p.raisedAt)}</p>
            <p>Due: {fmtDate(p.dueDate)}</p>
            <p className={p.paidAt ? "font-semibold text-emerald-700" : "font-semibold text-amber-700"}>{p.paidAt ? `Paid ${fmtDate(p.paidAt)}` : "Unpaid"}</p>
          </div>
        </div>
        <div className="text-sm">
          <p className="text-xs font-semibold uppercase text-slate-500">Bill to</p>
          <p className="font-semibold">{co.name}</p>
          <p>{co.address}</p>
          <p>GSTIN: {co.gst || "—"}</p>
        </div>
        <table className="w-full text-sm">
          <thead><tr className="border-b text-left text-xs uppercase text-slate-500"><th className="py-2">Description</th><th className="py-2 text-right">Amount</th></tr></thead>
          <tbody>
            {disc ? (
              <>
                <tr className="border-b"><td className="py-3">{desc}<br /><span className="text-xs text-slate-500">SAC 998512 (recruitment services){gstOn && " · price includes GST"}</span></td><td className="py-3 text-right">{inr(p.listPrice!)}</td></tr>
                <tr className="border-b text-emerald-700"><td className="py-2">Less: discount, coupon code {p.couponCode}</td><td className="py-2 text-right">− {inr(p.discount!)}</td></tr>
                <tr><td className="py-2 text-right text-slate-500">{gstOn ? "Taxable value (after discount)" : "Amount after discount"}</td><td className="py-2 text-right">{inr(taxable)}</td></tr>
              </>
            ) : (
              <tr className="border-b"><td className="py-3">{desc}<br /><span className="text-xs text-slate-500">SAC 998512 (recruitment services)</span></td><td className="py-3 text-right">{inr(taxable)}</td></tr>
            )}
            {gstOn && (interstate
              ? <tr><td className="py-1 text-right text-slate-500">IGST {GST_RATE}%</td><td className="py-1 text-right">{inr(gst)}</td></tr>
              : <>
                  <tr><td className="py-1 text-right text-slate-500">CGST {GST_RATE / 2}%</td><td className="py-1 text-right">{inr(Math.floor(gst / 2))}</td></tr>
                  <tr><td className="py-1 text-right text-slate-500">SGST {GST_RATE / 2}%</td><td className="py-1 text-right">{inr(gst - Math.floor(gst / 2))}</td></tr>
                </>)}
            <tr className="border-t text-base font-bold"><td className="py-3 text-right">Total</td><td className="py-3 text-right">{inr(p.amount)}</td></tr>
          </tbody>
        </table>
        <p className="text-xs text-slate-500">{gstOn ? "Prices include GST." : "Not registered under GST, so no GST is charged."} This is a computer-generated invoice.</p>
      </Card>
    </div>
  );
}
