"use client";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { BRAND, BROWSE_FEE, DOMAIN, couponDiscount, couponLabel, normCode, type PlanCoupon } from "@/lib/config";
import type { Company } from "@/lib/types";
import { digits10, fmtDate, inr, todayISO } from "@/lib/format";
import { Button, Card, cx } from "@/components/ui";

/** Random code that is easy to read out (no 0/O or 1/I). */
const randomCode = () => "CC" + Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[b % 32]).join("");
const plusDays = (iso: string, n: number) => new Date(Date.parse(iso) + n * 86400000).toISOString().slice(0, 10);
const rs = (n: number) => "₹" + n.toLocaleString("en-IN");

/** Ready-to-send message for a company. */
const shareText = (c: PlanCoupon, co?: Company) =>
  `${co ? `Hello ${co.contactName || co.name},\n\n` : ""}Your ${BRAND} coupon code: ${c.code}\n` +
  `${couponLabel(c)} on the browsing plan: pay ${rs(BROWSE_FEE - couponDiscount(c))} instead of ${rs(BROWSE_FEE)}.` +
  `${co ? ` This code is only for ${co.name}.` : ""}${c.maxUses === 1 ? " One-time use." : ""}${c.validTill ? ` Valid till ${fmtDate(c.validTill)}.` : ""}\n` +
  `Apply it on the Billing page: https://${DOMAIN}/employer/billing-and-unlocks`;
const subjectOf = (c: PlanCoupon) => `Your ${BRAND} coupon: ${couponLabel(c)} on the browsing plan`;

function Share({ c, co, busy, sent, onEmail }: { c: PlanCoupon; co?: Company; busy: boolean; sent?: string; onEmail: () => void }) {
  const [copied, setCopied] = useState(false);
  const wa = co?.phone ? `https://wa.me/91${digits10(co.phone)}?text=` : "https://wa.me/?text=";
  return (
    <>
      <button className="text-sky-700 underline" disabled={busy} onClick={onEmail}>{co ? "Send email" : "Email all companies"}</button>
      <a className="text-emerald-700 underline" target="_blank" rel="noreferrer" href={wa + encodeURIComponent(shareText(c, co))}>WhatsApp</a>
      <button className="underline" onClick={async () => { await navigator.clipboard.writeText(shareText(c, co)).catch(() => {}); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>{copied ? "Copied" : "Copy"}</button>
      {sent && <span className="font-normal text-emerald-700">{sent} ✓</span>}
    </>
  );
}

const VALIDITY = [
  { id: "7", label: "7 days" },
  { id: "30", label: "30 days" },
  { id: "date", label: "Pick a date" },
  { id: "none", label: "No end date" },
] as const;
type Validity = (typeof VALIDITY)[number]["id"];

const blank = { code: "", kind: "pct" as PlanCoupon["kind"], value: 10, validity: "7" as Validity, validTill: "", maxUses: 0, note: "", type: "general" as "general" | "specific", companyId: "" };

// Owner: discount codes for the company browsing plan (the plan companies need to post jobs and browse profiles).
// General codes work for every company; a specific code works only for the one company it was made for.
export function OwnerCoupons() {
  const { db, setPlanCoupons, sendNotice } = useStore();
  const list = db.planCoupons ?? [];
  const [f, setF] = useState(blank);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [made, setMade] = useState<string>();
  const [sent, setSent] = useState<Record<string, string>>({});
  const today = todayISO();
  const companies = [...db.companies].sort((a, b) => a.name.localeCompare(b.name));
  const coOf = (id?: string) => (id ? db.companies.find((c) => c.id === id) : undefined);
  const usedBy = (code: string) => db.payments.filter((p) => p.couponCode === code);
  const approved = db.companies.filter((c) => c.approved && c.email);

  const save = async (next: PlanCoupon[], done: string) => {
    setBusy(true); setMsg("");
    const err = await setPlanCoupons(next);
    setBusy(false);
    setMsg(err ?? done);
    return !err;
  };
  const validTill = f.validity === "7" ? plusDays(today, 6) : f.validity === "30" ? plusDays(today, 29) : f.validity === "date" ? f.validTill : "";
  const add = async () => {
    const specific = f.type === "specific";
    if (specific && !f.companyId) { setMsg("Choose the company this code is for."); return; }
    if (!(Number(f.value) > 0)) { setMsg("Enter the discount."); return; }
    if (f.validity === "date" && !f.validTill) { setMsg("Pick the last date."); return; }
    let code = normCode(f.code);
    if (!code) { do code = randomCode(); while (list.some((c) => c.code === code)); }
    if (code.length < 3) { setMsg("Code needs at least 3 letters or digits."); return; }
    if (list.some((c) => c.code === code)) { setMsg(`${code} already exists.`); return; }
    const c: PlanCoupon = {
      code, kind: f.kind, value: Number(f.value), validTill, maxUses: specific ? 1 : Number(f.maxUses), active: true, note: f.note, createdAt: today,
      ...(specific ? { companyId: f.companyId } : {}),
    };
    if (await save([c, ...list], `Code ${code} created${specific ? ` for ${coOf(f.companyId)?.name}` : " for all companies"}. Send it below.`)) {
      setMade(code); setF({ ...blank, kind: f.kind, value: f.value, type: f.type });
    }
  };
  const toggle = (code: string) => save(list.map((c) => (c.code === code ? { ...c, active: !c.active } : c)), "Saved.");
  const remove = (code: string) => {
    if (!window.confirm(`Delete code ${code}? Companies can't use it any more. Old invoices keep their discount.`)) return;
    save(list.filter((c) => c.code !== code), `Code ${code} deleted.`);
  };
  /** Bell + email to the company (or every approved company for a general code). */
  const email = (c: PlanCoupon) => {
    const co = coOf(c.companyId);
    if (co) {
      if (!co.email) { setMsg(`${co.name} has no email on file.`); return; }
      sendNotice([{ kind: "company", id: co.id }], subjectOf(c), shareText(c, co));
      setSent({ ...sent, [c.code]: `Emailed to ${co.email}` });
      return;
    }
    if (!approved.length) { setMsg("No approved companies with an email yet."); return; }
    if (!window.confirm(`Email code ${c.code} to all ${approved.length} approved companies? It also shows in their bell.`)) return;
    sendNotice(approved.map((x) => ({ kind: "company" as const, id: x.id })), subjectOf(c), shareText(c));
    setSent({ ...sent, [c.code]: `Emailed to ${approved.length} companies` });
  };

  const preview = f.value > 0 ? BROWSE_FEE - couponDiscount({ kind: f.kind, value: Number(f.value) }) : BROWSE_FEE;
  const chip = (on: boolean) => cx("rounded-full px-3 py-1.5 text-sm font-semibold ring-1", on ? "bg-slate-900 text-white ring-slate-900" : "bg-white text-slate-700 ring-slate-300 hover:bg-slate-50");
  const madeC = list.find((c) => c.code === made);
  return (
    <div className="space-y-6">
      <Card>
        <h2 className="text-lg font-bold">New coupon code</h2>
        <p className="text-sm text-slate-500">Works only on the company browsing plan ({inr(BROWSE_FEE)} / month), which companies need to post jobs and browse profiles. Each company can use a code once.</p>

        <p className="mt-4 text-sm font-semibold">Who can use it</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <button className={chip(f.type === "general")} onClick={() => setF({ ...f, type: "general" })}>General: all companies</button>
          <button className={chip(f.type === "specific")} onClick={() => setF({ ...f, type: "specific" })}>Specific: one company only</button>
        </div>
        {f.type === "specific" && (
          <label className="mt-3 block text-sm"><span className="font-semibold">Company</span>
            <select className="mt-1 w-full max-w-md" value={f.companyId} onChange={(e) => setF({ ...f, companyId: e.target.value })}>
              <option value="">Choose a company…</option>
              {companies.map((c) => <option key={c.id} value={c.id}>{c.name}{c.city ? `, ${c.city}` : ""}{c.approved ? "" : " (awaiting approval)"}</option>)}
            </select>
            <span className="mt-1 block text-xs text-slate-500">Only this company can use the code, one time. Any other company is told the code is not valid.</span>
          </label>
        )}

        <p className="mt-4 text-sm font-semibold">Valid for</p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {VALIDITY.map((v) => <button key={v.id} className={chip(f.validity === v.id)} onClick={() => setF({ ...f, validity: v.id })}>{v.label}</button>)}
          {f.validity === "date" && <input type="date" min={today} value={f.validTill} onChange={(e) => setF({ ...f, validTill: e.target.value })} />}
          {validTill && <span className="text-sm text-slate-500">Last day: <b>{fmtDate(validTill)}</b></span>}
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="block text-sm"><span className="font-semibold">Discount</span>
            <div className="mt-1 flex gap-2">
              <select value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value as PlanCoupon["kind"] })}>
                <option value="pct">% off</option>
                <option value="flat">₹ off</option>
              </select>
              <input type="number" min={1} max={f.kind === "pct" ? 100 : BROWSE_FEE} className="w-full" value={f.value} onChange={(e) => setF({ ...f, value: Number(e.target.value) })} />
            </div></label>
          <label className="block text-sm"><span className="font-semibold">Code (leave empty to make one)</span>
            <input className="mt-1 w-full uppercase placeholder:normal-case" placeholder="e.g. LAUNCH50" maxLength={20} value={f.code} onChange={(e) => setF({ ...f, code: normCode(e.target.value) })} /></label>
          {f.type === "general" && (
            <label className="block text-sm"><span className="font-semibold">How many companies (0 = no limit)</span>
              <input type="number" min={0} className="mt-1 w-full" value={f.maxUses} onChange={(e) => setF({ ...f, maxUses: Number(e.target.value) })} /></label>
          )}
          <label className="block text-sm sm:col-span-2 lg:col-span-3"><span className="font-semibold">Note for yourself (optional)</span>
            <input className="mt-1 w-full" placeholder="e.g. Launch offer for CA firms" maxLength={120} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></label>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button variant="gold" disabled={busy} onClick={add}>Create code</Button>
          <span className="text-sm text-slate-600">Company pays <b>{inr(preview)}</b> instead of {inr(BROWSE_FEE)}{preview === 0 && " (free month)"}.</span>
          {msg && <span className={cx("text-sm", /created|deleted|Saved/.test(msg) ? "text-emerald-700" : "text-rose-600")}>{msg}</span>}
        </div>
        {madeC && (
          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-amber-50 p-4 text-sm ring-1 ring-amber-200">
            <span>New code <b className="font-mono text-base">{madeC.code}</b> ({couponLabel(madeC)}{madeC.validTill ? `, till ${fmtDate(madeC.validTill)}` : ""}){coOf(madeC.companyId) ? <> for <b>{coOf(madeC.companyId)!.name}</b></> : " for all companies"}. Send it:</span>
            <span className="flex flex-wrap gap-3 text-xs font-semibold"><Share c={madeC} co={coOf(madeC.companyId)} busy={busy} sent={sent[madeC.code]} onEmail={() => email(madeC)} /></span>
          </div>
        )}
      </Card>

      <Card className="overflow-x-auto">
        <h2 className="text-lg font-bold">Coupon codes ({list.length})</h2>
        {list.length === 0 ? <p className="mt-3 text-sm text-slate-500">No codes yet.</p> : (
          <table className="mt-4 w-full min-w-[860px] text-left text-sm">
            <thead><tr className="text-xs uppercase text-slate-500">{["Code", "For", "Discount", "Company pays", "Last date", "Used", "Status", ""].map((h) => <th key={h} className="py-2 pr-3 font-semibold">{h}</th>)}</tr></thead>
            <tbody>
              {list.map((c) => {
                const used = usedBy(c.code);
                const co = coOf(c.companyId);
                const expired = !!c.validTill && c.validTill < today;
                const full = c.maxUses > 0 && used.length >= c.maxUses;
                const status = !c.active ? "Off" : full ? (c.maxUses === 1 ? "Used" : "Fully used") : expired ? "Expired" : "Live";
                return (
                  <tr key={c.code} className="border-t border-slate-100 align-top">
                    <td className="py-2 pr-3"><b className="font-mono">{c.code}</b>{c.note && <span className="block text-xs text-slate-500">{c.note}</span>}</td>
                    <td className="py-2 pr-3">
                      {c.companyId
                        ? <><span className="rounded-full bg-violet-100 px-2 py-0.5 text-xs font-semibold text-violet-800">Specific</span><span className="mt-1 block text-xs font-semibold">{co?.name ?? "Company removed"}</span>{co?.email && <span className="block text-xs text-slate-500">{co.email}</span>}</>
                        : <span className="rounded-full bg-sky-100 px-2 py-0.5 text-xs font-semibold text-sky-800">General: all companies</span>}
                    </td>
                    <td className="py-2 pr-3">{couponLabel(c)}</td>
                    <td className="py-2 pr-3">{inr(BROWSE_FEE - couponDiscount(c))}</td>
                    <td className="py-2 pr-3">{c.validTill ? fmtDate(c.validTill) : "No end date"}</td>
                    <td className="py-2 pr-3">
                      {used.length}{c.maxUses > 0 ? ` / ${c.maxUses}` : ""}
                      {used.length > 0 && !c.companyId && <span className="block text-xs text-slate-500">{used.map((p) => coOf(p.companyId)?.name ?? p.companyId).join(", ")}</span>}
                    </td>
                    <td className="py-2 pr-3"><span className={cx("rounded-full px-2 py-0.5 text-xs font-semibold", status === "Live" ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600")}>{status}</span></td>
                    <td className="py-2"><div className="flex max-w-[260px] flex-wrap gap-x-3 gap-y-1 text-xs font-semibold">
                      {status === "Live" && <Share c={c} co={co} busy={busy} sent={sent[c.code]} onEmail={() => email(c)} />}
                      <button disabled={busy} className="underline" onClick={() => toggle(c.code)}>{c.active ? "Turn off" : "Turn on"}</button>
                      <button disabled={busy} className="text-rose-700 underline" onClick={() => remove(c.code)}>Delete</button>
                    </div></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
