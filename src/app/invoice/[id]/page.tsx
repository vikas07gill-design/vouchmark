"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useStore } from "@/lib/store";
import { BRAND, DOMAIN } from "@/lib/config";
import { fmtDate, inr } from "@/lib/format";
import { Button, Card } from "@/components/ui";

// Printable invoice for one payment. Use the browser's "Save as PDF" to download.
// GST comes from the invoice itself (as it was on the day it was billed), so later setting changes never alter it.
export default function Invoice() {
  const { id } = useParams<{ id: string }>();
  const { ready, db } = useStore();
  if (!ready) return null;
  const p = db.payments.find((x) => x.id === id);
  const co = p?.companyId ? db.companies.find((c) => c.id === p.companyId) : undefined;
  const cand = p?.candidateId ? db.candidates.find((c) => c.id === p.candidateId) : undefined;
  if (!p || (!co && !cand)) return <Card className="text-center text-slate-500">Invoice not found.</Card>;
  const t = p.tax;
  const list = p.listPrice ?? p.amount;
  const disc = !!p.couponCode && !!p.discount;
  const net = list - (disc ? p.discount! : 0);
  // Place of supply: a company in another state pays IGST; same state (or a job seeker) pays CGST + SGST.
  const interstate = !!t && !!co?.gst && co.gst.slice(0, 2) !== t.gstin.slice(0, 2);
  const desc = p.note.toLowerCase().startsWith(p.kind.toLowerCase().split(" ")[0]) ? p.note : `${p.kind}: ${p.note}`;
  const sac = p.kind === "Course fee" || p.kind === "Seminar fee" ? "SAC 999293 (training services)" : "SAC 998512 (recruitment services)";
  const no = `INV-${(p.raisedAt || "").slice(0, 7).replace("-", "")}-${p.id.toUpperCase().slice(-6)}`;
  const back = db.session?.role === "owner" ? "/admin" : cand ? "/learn" : "/employer/billing-and-unlocks";
  const r = (label: string, value: string, cls = "") => <tr className={cls}><td className="py-1 text-right text-slate-500">{label}</td><td className="py-1 text-right">{value}</td></tr>;
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="no-print flex justify-between">
        <Link href={back} className="text-sm text-slate-500">← Back</Link>
        <Button onClick={() => window.print()}>Download / print</Button>
      </div>
      <Card className="space-y-6 p-10">
        <div className="flex flex-wrap justify-between gap-4">
          <div>
            <p className="text-2xl font-extrabold">{t?.legalName || BRAND}</p>
            <p className="text-sm text-slate-500">{t?.address || DOMAIN}</p>
            {t && <p className="text-sm text-slate-500">GSTIN: {t.gstin}</p>}
          </div>
          <div className="text-right text-sm">
            <p className="text-lg font-bold">{t ? "Tax invoice" : "Invoice"}</p>
            <p>No. <b>{no}</b></p>
            <p>Date: {fmtDate(p.raisedAt)}</p>
            <p>Due: {fmtDate(p.dueDate)}</p>
            <p className={p.paidAt ? "font-semibold text-emerald-700" : "font-semibold text-amber-700"}>{p.paidAt ? `Paid ${fmtDate(p.paidAt)}` : "Unpaid"}</p>
          </div>
        </div>
        <div className="text-sm">
          <p className="text-xs font-semibold uppercase text-slate-500">Bill to</p>
          {co ? <>
            <p className="font-semibold">{co.name}</p>
            <p>{co.address}</p>
            <p>GSTIN: {co.gst || "—"}</p>
          </> : <>
            <p className="font-semibold">{cand!.contact.fullName}</p>
            <p>{cand!.contact.email}</p>
          </>}
        </div>
        <table className="w-full text-sm">
          <thead><tr className="border-b text-left text-xs uppercase text-slate-500"><th className="py-2">Description</th><th className="py-2 text-right">Amount</th></tr></thead>
          <tbody>
            <tr className="border-b"><td className="py-3">{desc}<br /><span className="text-xs text-slate-500">{sac}{t?.inclusive && " · price includes GST"}</span></td><td className="py-3 text-right">{inr(list)}</td></tr>
            {disc && <tr className="border-b text-emerald-700"><td className="py-2">Less: discount, coupon code {p.couponCode}</td><td className="py-2 text-right">− {inr(p.discount!)}</td></tr>}
            {t ? <>
              {r(t.inclusive ? "Taxable value (price less GST)" : disc ? "Taxable value (after discount)" : "Taxable value", inr(t.taxable))}
              {interstate
                ? r(`IGST ${t.rate}%`, inr(t.gst))
                : <>{r(`CGST ${t.rate / 2}%`, inr(Math.floor(t.gst / 2)))}{r(`SGST ${t.rate / 2}%`, inr(t.gst - Math.floor(t.gst / 2)))}</>}
            </> : disc && r("Amount after discount", inr(net))}
            <tr className="border-t text-base font-bold"><td className="py-3 text-right">Total</td><td className="py-3 text-right">{inr(p.amount)}</td></tr>
          </tbody>
        </table>
        <p className="text-xs text-slate-500">{t ? (t.inclusive ? "Price includes GST." : "GST is charged on top of the price.") : "Not registered under GST, so no GST is charged."} This is a computer-generated invoice.</p>
      </Card>
    </div>
  );
}
