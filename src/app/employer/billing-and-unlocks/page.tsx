"use client";
import Link from "next/link";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { BROWSE_DAYS, BROWSE_FEE, UNLOCK_DAYS, UNLOCK_FEE_UNVERIFIED, UNLOCK_FEE_VERIFIED, joiningFeeLabel } from "@/lib/config";
import { unlockEnd } from "@/lib/engine";
import { fmtDate, inr, todayISO } from "@/lib/format";
import { Button, Card, PageHeader, cx } from "@/components/ui";
import { MyPayRequests } from "@/components/MyPayRequests";

const daysLeft = (end: string, today: string) => Math.round((Date.parse(end) - Date.parse(today)) / 86400000) + 1;

export default function BillingAndUnlocks() {
  const { ready, db, company, companyAccess, myShortlist, payInvoice } = useStore();
  if (!ready || !company) return null;
  const today = todayISO();
  const sub = company.subscription;
  const name = (id: string) => {
    const c = db.candidates.find((x) => x.id === id);
    return c?.contact.fullName || `${c?.status === "Tested" ? "Verified" : "Unverified"} ${c?.role ?? "profile"} · ${id.toUpperCase()}`;
  };
  const unlocks = myShortlist.filter((s) => s.status !== "Shortlisted")
    .map((s) => ({ s, end: unlockEnd(s), c: db.candidates.find((x) => x.id === s.candidateId) }))
    .sort((a, b) => b.end.localeCompare(a.end));
  const active = unlocks.filter((u) => u.s.status === "Hired" || u.end >= today);
  const ended = unlocks.filter((u) => u.s.status !== "Hired" && u.end < today);
  const invoices = [...db.payments].sort((a, b) => b.raisedAt.localeCompare(a.raisedAt));
  const spent = db.payments.filter((p) => p.paidAt).reduce((n, p) => n + p.amount, 0);

  return (
    <div className="space-y-8">
      <PageHeader eyebrow={company.name} title="Billing" sub="Your browsing plan, every contact you've unlocked and joining fees, in one place." />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className={cx("lg:col-span-2", companyAccess === "active" ? "border-emerald-200" : "border-amber-300")}>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Browsing plan</p>
          <p className="mt-1 text-3xl font-extrabold">{inr(BROWSE_FEE)} <span className="text-base font-semibold text-slate-500">/ month</span></p>
          <p className="mt-2 text-sm text-slate-600">See every verified and unverified profile: badge, expected in-hand salary, evaluator notes and skills. Mobile number and email stay hidden until you unlock a profile.</p>
          <div className="mt-4 rounded-xl bg-slate-50 p-4 text-sm">
            {companyAccess === "pending" && <p><b>Awaiting approval.</b> We check your GST details first, usually within one working day. You can buy the plan after that.</p>}
            {companyAccess === "none" && <p><b>No plan yet.</b> Start the plan to browse all profiles.</p>}
            {companyAccess === "expired" && sub && <p><b>Your {sub.plan} ended on {fmtDate(sub.end)}.</b> Your shortlist and hiring cards are safe. Renew to browse and unlock again.</p>}
            {companyAccess === "active" && sub && <p><b>Active</b> · {sub.plan} · runs until <b>{fmtDate(sub.end)}</b> ({daysLeft(sub.end, today)} days left)</p>}
          </div>
          {companyAccess !== "pending" && <BuyPlan renew={companyAccess === "active"} />}
          <p className="mt-2 text-xs text-slate-500">{db.upiPay ? "Pay by UPI (Google Pay, PhonePe, Paytm or any bank app). Your plan starts as soon as we see the payment." : "Payments are not open yet, so the plan can only be started with a 100% discount code from us. Please write to support@careerchinta.com."}</p>
        </Card>
        <Card>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Prices</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li className="flex justify-between"><span>Browsing plan</span><b>{inr(BROWSE_FEE)} / month</b></li>
            <li className="flex justify-between"><span>Unlock verified profile</span><b>{inr(UNLOCK_FEE_VERIFIED)}</b></li>
            <li className="flex justify-between"><span>Unlock unverified profile</span><b>{inr(UNLOCK_FEE_UNVERIFIED)}</b></li>
            <li className="flex justify-between"><span>Each unlock open for</span><b>{UNLOCK_DAYS} days</b></li>
            <li className="flex justify-between gap-3"><span>Joining fee</span><b className="text-right">{joiningFeeLabel(db.joiningFee)}</b></li>
          </ul>
          <p className="mt-4 text-xs text-slate-500">Total paid so far: <b>{inr(spent)}</b></p>
        </Card>
      </div>

      <MyPayRequests />

      <Card>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">Open unlocks ({active.length})</h2>
          <Link href="/talent" className="text-sm font-semibold text-amber-700 underline">Find more profiles</Link>
        </div>
        {active.length === 0 ? <p className="mt-3 text-sm text-slate-500">No open unlocks.</p> : (
          <Table head={["Profile", "Type", "Paid", "Unlocked", "Open until", ""]}>
            {active.map(({ s, end, c }) => (
              <tr key={s.candidateId} className="border-t border-slate-100">
                <td className="py-2 pr-3 font-semibold">{name(s.candidateId)}</td>
                <td className="py-2 pr-3">{c?.status === "Tested" ? "Verified" : "Unverified"}</td>
                <td className="py-2 pr-3">{s.fee ? inr(s.fee) : "—"}</td>
                <td className="py-2 pr-3">{s.unlockedAt ? fmtDate(s.unlockedAt) : "—"}</td>
                <td className="py-2 pr-3">{s.status === "Hired" ? "Hired · stays open" : `${fmtDate(end)} (${daysLeft(end, today)} days left)`}</td>
                <td className="py-2"><Link href={`/talent/${s.candidateId}`} className="font-semibold underline">Open</Link></td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      {ended.length > 0 && (
        <Card>
          <h2 className="text-lg font-bold">Ended unlocks ({ended.length})</h2>
          <p className="text-sm text-slate-500">Mobile and email are hidden again. Unlock again from the profile for another {UNLOCK_DAYS} days.</p>
          <Table head={["Profile", "Type", "Ended", ""]}>
            {ended.map(({ s, end, c }) => (
              <tr key={s.candidateId} className="border-t border-slate-100">
                <td className="py-2 pr-3 font-semibold">{name(s.candidateId)}</td>
                <td className="py-2 pr-3">{c?.status === "Tested" ? "Verified" : "Unverified"}</td>
                <td className="py-2 pr-3">{fmtDate(end)}</td>
                <td className="py-2"><Link href={`/talent/${s.candidateId}`} className="font-semibold underline">Unlock again</Link></td>
              </tr>
            ))}
          </Table>
        </Card>
      )}

      <Card>
        <h2 className="text-lg font-bold">Invoices</h2>
        <p className="text-sm text-slate-500">Plan, unlock and joining fee invoices. A joining fee is raised when you confirm that a candidate has joined; part of it pays for the candidate&apos;s movie or food coupon.</p>
        {invoices.length === 0 ? <p className="mt-3 text-sm text-slate-500">No invoices yet.</p> : (
          <Table head={["For", "Amount", "Raised", "Due", "Status", ""]}>
            {invoices.map((p) => {
              const late = !p.paidAt && p.dueDate < today ? daysLeft(today, p.dueDate) - 1 : 0;
              return (
                <tr key={p.id} className="border-t border-slate-100">
                  <td className="py-2 pr-3">{p.kind}: {p.note}</td>
                  <td className="py-2 pr-3 font-semibold">{inr(p.amount)}{p.couponCode && <span className="block text-xs font-normal text-emerald-700">{inr(p.discount ?? 0)} off with {p.couponCode}</span>}</td>
                  <td className="py-2 pr-3">{fmtDate(p.raisedAt)}</td>
                  <td className="py-2 pr-3">{fmtDate(p.dueDate)}</td>
                  <td className="py-2 pr-3">{p.paidAt ? <span className="text-emerald-700">Paid {fmtDate(p.paidAt)}</span> : late > 0 ? <span className="font-semibold text-rose-700">{late} days overdue</span> : <span className="text-amber-700">Due</span>}</td>
                  <td className="py-2"><div className="flex flex-wrap gap-3">
                    <Link href={`/invoice/${p.id}`} className="font-semibold underline">GST invoice</Link>
                    {!p.paidAt && db.upiPay && <button className="font-semibold text-amber-700 underline" onClick={() => payInvoice(p.id)}>Pay by UPI</button>}
                  </div></td>
                </tr>
              );
            })}
          </Table>
        )}
        <p className="mt-3 text-xs text-slate-500">{db.upiPay ? "Settle a joining fee with Pay by UPI next to the invoice. It shows as paid once we see the money." : "To settle a joining fee, pay by bank transfer to the account on your invoice. Our team marks it as received."}</p>
      </Card>
      <CompanyDetails />
    </div>
  );
}

// Buy or extend the plan, with an optional discount code.
function BuyPlan({ renew }: { renew: boolean }) {
  const { buyPlan, checkCoupon } = useStore();
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [ok, setOk] = useState<{ code: string; label: string; discount: number; amount: number }>();
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const price = ok ? ok.amount : BROWSE_FEE;
  const apply = async () => {
    if (!code.trim()) return;
    setBusy(true); setMsg("");
    const r = await checkCoupon(code);
    setBusy(false);
    if (r.ok && r.code) setOk({ code: r.code, label: r.label ?? "", discount: r.discount ?? 0, amount: r.amount ?? BROWSE_FEE });
    else { setOk(undefined); setMsg(r.error ?? "This code is not valid."); }
  };
  const buy = async () => {
    setBusy(true); setMsg("");
    const err = await buyPlan(ok?.code);
    setBusy(false);
    if (err === "pending") { setOpen(false); return; } // the UPI payment window is open
    if (err) { setMsg(err); setOk(undefined); return; }
    setOk(undefined); setCode(""); setOpen(false);
    setMsg(renew ? `Plan extended by ${BROWSE_DAYS} days.` : "Plan started. You can now browse profiles and post jobs.");
  };
  const label = price === 0 ? (renew ? `Add ${BROWSE_DAYS} more days free` : "Start plan free") : renew ? `Add ${BROWSE_DAYS} more days · ${inr(price)}` : `Pay ${inr(price)} and start browsing`;
  return (
    <div className="mt-4 space-y-3">
      {ok ? (
        <div className="flex flex-wrap items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900 ring-1 ring-emerald-200">
          <span>Code <b>{ok.code}</b> applied ({ok.label}): <s className="text-slate-500">{inr(BROWSE_FEE)}</s> <b>{inr(ok.amount)}</b>, you save {inr(ok.discount)}.</span>
          <button className="text-xs font-semibold underline" onClick={() => { setOk(undefined); setCode(""); }}>Remove</button>
        </div>
      ) : open ? (
        <div className="flex flex-wrap items-center gap-2">
          <input aria-label="Coupon code" placeholder="Enter coupon code" className="w-48 uppercase placeholder:normal-case" value={code} maxLength={20}
            onChange={(e) => { setCode(e.target.value.toUpperCase()); setMsg(""); }} onKeyDown={(e) => { if (e.key === "Enter") apply(); }} />
          <Button variant="secondary" disabled={busy || !code.trim()} onClick={apply}>Apply</Button>
        </div>
      ) : (
        <button className="text-sm font-semibold text-amber-700 underline" onClick={() => setOpen(true)}>Have a coupon code?</button>
      )}
      <Button variant="gold" disabled={busy} onClick={buy}>{label}</Button>
      {msg && <p className={cx("text-sm", msg.startsWith("Plan") ? "text-emerald-700" : "text-rose-600")}>{msg}</p>}
    </div>
  );
}

// Company details the employer can correct themselves (shown on invoices).
function CompanyDetails() {
  const { company, updateCompany } = useStore();
  const [f, setF] = useState({ name: company?.name ?? "", contactName: company?.contactName ?? "", city: company?.city ?? "", address: company?.address ?? "", gst: company?.gst ?? "" });
  const [msg, setMsg] = useState("");
  if (!company) return null;
  const field = (k: keyof typeof f, label: string, wide = false) => (
    <label className={cx("block text-sm", wide && "sm:col-span-2")}>
      <span className="font-semibold">{label}</span>
      <input className="mt-1 w-full" value={f[k]} onChange={(e) => { setF({ ...f, [k]: e.target.value }); setMsg(""); }} />
    </label>
  );
  return (
    <Card>
      <h2 id="company-details" className="text-lg font-bold">Company details</h2>
      <p className="text-sm text-slate-500">Used on your invoices. Phone and email are your login, so write to us to change them.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {field("name", "Company name")}
        {field("contactName", "Contact person")}
        {field("city", "City")}
        {field("gst", "GST number (15 characters)")}
        {field("address", "Office address", true)}
      </div>
      <div className="mt-4 flex items-center gap-3">
        <Button onClick={() => {
          const gst = f.gst.trim().toUpperCase();
          if (gst && !/^[0-9A-Z]{15}$/.test(gst)) { setMsg("GST number should be 15 letters and digits."); return; }
          updateCompany(company.id, { ...f, gst }); setMsg("Saved.");
        }}>Save details</Button>
        {msg && <span className={cx("text-sm", msg === "Saved." ? "text-emerald-700" : "text-rose-600")}>{msg}</span>}
      </div>
    </Card>
  );
}

function Table({ head, children }: { head: string[]; children: React.ReactNode }) {
  return (
    <div className="mt-3 overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead><tr className="text-xs uppercase text-slate-500">{head.map((h) => <th key={h} className="py-2 pr-3 font-semibold">{h}</th>)}</tr></thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
