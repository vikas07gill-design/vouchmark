"use client";
import Link from "next/link";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { BROWSE_DAYS, BROWSE_FEE, UNLOCK_DAYS, UNLOCK_FEE_UNVERIFIED, UNLOCK_FEE_VERIFIED, joiningFeeLabel, FREE_NOW } from "@/lib/config";
import { unlockEnd } from "@/lib/engine";
import { fmtDate, inr, todayISO } from "@/lib/format";
import { Button, Card, cx } from "@/components/ui";
import { MyPayRequests } from "@/components/MyPayRequests";
import { Fold, GlassStat, Ring, HeroCard } from "@/components/depth";

const daysLeft = (end: string, today: string) => Math.round((Date.parse(end) - Date.parse(today)) / 86400000) + 1;

export default function BillingAndUnlocks() {
  const { ready, db, company, companyAccess, myShortlist, payInvoice, pendingPay } = useStore();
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
    <div className="space-y-5">
      <HeroCard>
        <div className="flex items-start gap-4">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-400">{company.name}</p>
            <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">Billing</h1>
            <p className="mt-1 text-sm text-slate-300">
              {companyAccess === "pending" && "Awaiting approval. We check your GST details first, usually within one working day."}
              {companyAccess === "none" && "No plan yet. Start the plan to browse all profiles."}
              {companyAccess === "expired" && sub && `Your ${sub.plan} ended on ${fmtDate(sub.end)}. Your shortlist and hiring cards are safe.`}
              {FREE_NOW && companyAccess === "active" && "Searching profiles and opening contacts is free right now. You pay only a joining fee when someone joins you."}
              {!FREE_NOW && companyAccess === "active" && sub && `${sub.plan} · runs until ${fmtDate(sub.end)}`}
            </p>
          </div>
          {!FREE_NOW && companyAccess === "active" && sub && <Ring pct={Math.min(100, Math.round((daysLeft(sub.end, today) / BROWSE_DAYS) * 100))} label={`${daysLeft(sub.end, today)}d`} sub="left" />}
        </div>
        <div className="mt-5 grid grid-cols-3 gap-2 sm:gap-3">
          <GlassStat n={FREE_NOW ? "Free" : inr(BROWSE_FEE)} l={FREE_NOW ? "Search and unlock" : "Plan per month"} />
          <GlassStat n={active.length} l="Open unlocks" />
          <GlassStat n={inr(spent)} l="Paid so far" />
        </div>
        {!FREE_NOW && companyAccess !== "pending" && <BuyPlan renew={companyAccess === "active"} />}
        {!FREE_NOW && <p className="mt-2 text-xs text-slate-400">{db.upiPay ? "Pay by UPI (Google Pay, PhonePe, Paytm or any bank app). Your plan starts as soon as we see the payment." : "Payments are not open yet, so the plan can only be started with a 100% discount code from us. Please write to support@careerchinta.com."}</p>}
      </HeroCard>

      <MyPayRequests />

      <Fold title="Prices" note={FREE_NOW ? "Free, plus a joining fee" : `${inr(BROWSE_FEE)} / month`}>
        <p className="text-sm text-slate-600">{FREE_NOW ? "You can see" : "The plan shows"} every verified and unverified profile: badge, expected in-hand salary, evaluator notes and skills. Mobile number and email stay hidden until you unlock a profile.</p>
        <ul className="mt-3 space-y-2 text-sm">
          <li className="flex justify-between"><span>Post a job</span><b>Free</b></li>
          <li className="flex justify-between"><span>Search all profiles</span><b>{FREE_NOW ? "Free" : `${inr(BROWSE_FEE)} / month`}</b></li>
          <li className="flex justify-between"><span>Unlock verified profile</span><b>{FREE_NOW ? "Free" : inr(UNLOCK_FEE_VERIFIED)}</b></li>
          <li className="flex justify-between"><span>Unlock unverified profile</span><b>{FREE_NOW ? "Free" : inr(UNLOCK_FEE_UNVERIFIED)}</b></li>
          <li className="flex justify-between"><span>Each unlock open for</span><b>{UNLOCK_DAYS} days</b></li>
          <li className="flex justify-between gap-3"><span>Joining fee</span><b className="text-right">{joiningFeeLabel(db.joiningFee)}</b></li>
        </ul>
      </Fold>

      <Fold title="Open unlocks" note={`${active.length}`} open={active.length > 0}>
        <Link href="/talent" className="text-sm font-semibold text-orange-600">Find more profiles →</Link>
        {active.length === 0 ? <p className="mt-3 text-sm text-slate-500">No open unlocks.</p> : (
          <ul className="mt-3 space-y-2">
            {active.map(({ s, end, c }) => (
              <li key={s.candidateId}>
                <Link href={`/talent/${s.candidateId}`} className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 p-3 text-sm">
                  <span className="min-w-0">
                    <b className="block truncate">{name(s.candidateId)}</b>
                    <span className="text-slate-500">{c?.status === "Tested" ? "Verified" : "Unverified"} · {s.fee ? inr(s.fee) : s.fee === 0 ? "Free" : "—"}{s.unlockedAt ? ` · unlocked ${fmtDate(s.unlockedAt)}` : ""}</span>
                  </span>
                  <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">{s.status === "Hired" ? "Hired · stays open" : `${daysLeft(end, today)} days left`}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Fold>

      {ended.length > 0 && (
        <Fold title="Ended unlocks" note={`${ended.length}`}>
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
        </Fold>
      )}

      <Fold title="Invoices" note={`${invoices.filter((p) => !p.paidAt).length} due · ${invoices.length} total`} open={invoices.some((p) => !p.paidAt)}>
        <p className="text-sm text-slate-500">{FREE_NOW ? "Only joining fees are charged right now. " : "Plan, unlock and joining fee invoices. "}A joining fee is raised when you confirm that a candidate has joined; part of it pays for the candidate&apos;s movie or food coupon.</p>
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
                    {!p.paidAt && db.upiPay && <button className="font-semibold text-amber-700 underline" onClick={() => payInvoice(p.id)}>{pendingPay("payInvoice", [p.id]) ? "Paid? Enter UTR" : "Pay by UPI"}</button>}
                  </div></td>
                </tr>
              );
            })}
          </Table>
        )}
        <p className="mt-3 text-xs text-slate-500">{db.upiPay ? "Settle a joining fee with Pay by UPI next to the invoice. It shows as paid once we see the money." : "To settle a joining fee, pay by bank transfer to the account on your invoice. Our team marks it as received."}</p>
      </Fold>
      <CompanyDetails />
    </div>
  );
}

// Buy or extend the plan. Checkout shows the coupon box and GST.
function BuyPlan({ renew }: { renew: boolean }) {
  const { db, buyPlan, pendingPay } = useStore();
  const open = pendingPay("buyPlan", []);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const buy = async () => {
    setBusy(true); setMsg("");
    const r = await buyPlan();
    setBusy(false);
    if (r === undefined) setMsg(renew ? `Plan extended by ${BROWSE_DAYS} days.` : "Plan started. You can now browse all profiles.");
  };
  const plusGst = db.gst?.company === "exclusive" ? " + GST" : "";
  return (
    <div className="mt-4 space-y-2">
      <Button variant="gold" disabled={busy} onClick={buy}>{open ? "Payment pending · Enter UTR" : renew ? `Add ${BROWSE_DAYS} more days · ${inr(BROWSE_FEE)}${plusGst}` : `Buy plan · ${inr(BROWSE_FEE)}${plusGst}`}</Button>
      <p className="text-xs text-slate-400">Have a coupon code? Enter it at checkout.</p>
      {msg && <p className="text-sm text-emerald-400">{msg}</p>}
    </div>
  );
}

// Company details the employer can correct themselves (shown on invoices).
function CompanyDetails() {
  const { company, updateCompany } = useStore();
  const [f, setF] = useState({ name: company?.name ?? "", contactName: company?.contactName ?? "", city: company?.city ?? "", address: company?.address ?? "", gst: company?.gst ?? "" });
  const [msg, setMsg] = useState("");
  if (!company) return null;
  // Name and GST were checked at approval: the employer can't change them afterwards (a missing GST can be added).
  const locked = (k: keyof typeof f) => company.approved && (k === "name" || (k === "gst" && !!company.gst));
  const field = (k: keyof typeof f, label: string, wide = false) => (
    <label className={cx("block text-sm", wide && "sm:col-span-2")}>
      <span className="font-semibold">{label}</span>
      <input className={cx("mt-1 w-full", locked(k) && "opacity-60")} readOnly={locked(k)} value={f[k]} onChange={(e) => { setF({ ...f, [k]: e.target.value }); setMsg(""); }} />
    </label>
  );
  return (
    <Card>
      <h2 id="company-details" className="text-lg font-bold">Company details</h2>
      <p className="text-sm text-slate-500">Used on your invoices. Phone and email are your login{company.approved ? ", and the company name and GST number were checked at approval" : ""}, so write to us to change them.</p>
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
