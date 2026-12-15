"use client";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { BRAND, BROWSE_FEE, DOMAIN, couponDiscount, couponLabel, normCode, type PlanCoupon } from "@/lib/config";
import { fmtDate, inr, todayISO } from "@/lib/format";
import { Button, Card, cx } from "@/components/ui";

/** Random code that is easy to read out (no 0/O or 1/I). */
const randomCode = () => "CC" + Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[b % 32]).join("");
const plusDays = (iso: string, n: number) => new Date(Date.parse(iso) + n * 86400000).toISOString().slice(0, 10);
/** Ready-to-send message for a company. */
const shareText = (c: PlanCoupon) =>
  `Your ${BRAND} coupon code: ${c.code}\n${couponLabel(c)} on the browsing plan (pay ${"₹" + (BROWSE_FEE - couponDiscount(c)).toLocaleString("en-IN")} instead of ${"₹" + BROWSE_FEE.toLocaleString("en-IN")}).` +
  `${c.maxUses === 1 ? " One-time use." : ""}${c.validTill ? ` Valid till ${fmtDate(c.validTill)}.` : ""}\nApply it on the Billing page: https://${DOMAIN}/employer/billing-and-unlocks`;

function ShareButtons({ c }: { c: PlanCoupon }) {
  const [copied, setCopied] = useState(false);
  return (
    <>
      <button className="underline" onClick={async () => { await navigator.clipboard.writeText(shareText(c)).catch(() => {}); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>{copied ? "Copied" : "Copy message"}</button>
      <a className="text-emerald-700 underline" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(shareText(c))}`}>WhatsApp</a>
    </>
  );
}

const blank = { code: "", kind: "pct" as PlanCoupon["kind"], value: 10, validTill: "", maxUses: 0, note: "" };

// Owner: discount codes for the company browsing plan (the plan companies need to post jobs and browse profiles).
export function OwnerCoupons() {
  const { db, setPlanCoupons } = useStore();
  const list = db.planCoupons ?? [];
  const [f, setF] = useState(blank);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [made, setMade] = useState<PlanCoupon>();
  const today = todayISO();
  const coName = (id: string) => db.companies.find((c) => c.id === id)?.name ?? id;
  const usedBy = (code: string) => db.payments.filter((p) => p.couponCode === code);

  const save = async (next: PlanCoupon[], done: string) => {
    setBusy(true); setMsg("");
    const err = await setPlanCoupons(next);
    setBusy(false);
    setMsg(err ?? done);
    return !err;
  };
  const add = async () => {
    const code = normCode(f.code);
    if (code.length < 3) { setMsg("Code needs at least 3 letters or digits."); return; }
    if (list.some((c) => c.code === code)) { setMsg(`${code} already exists.`); return; }
    if (await save([{ ...f, code, value: Number(f.value), maxUses: Number(f.maxUses), active: true, createdAt: today }, ...list], `Code ${code} created.`)) setF(blank);
  };
  /** One code for one company, valid for 7 days (today + 6), gone once used. */
  const quick = async () => {
    if (!(Number(f.value) > 0)) { setMsg("Enter the discount first."); return; }
    let code = randomCode();
    while (list.some((c) => c.code === code)) code = randomCode();
    const c: PlanCoupon = { code, kind: f.kind, value: Number(f.value), validTill: plusDays(today, 6), maxUses: 1, active: true, note: f.note, createdAt: today };
    if (await save([c, ...list], `Code ${code} created for one company, valid till ${fmtDate(c.validTill)}.`)) { setMade(c); setF({ ...blank, kind: f.kind, value: f.value }); }
  };
  const toggle = (code: string) => save(list.map((c) => (c.code === code ? { ...c, active: !c.active } : c)), "Saved.");
  const remove = (code: string) => {
    if (!window.confirm(`Delete code ${code}? Companies can't use it any more. Old invoices keep their discount.`)) return;
    save(list.filter((c) => c.code !== code), `Code ${code} deleted.`);
  };

  const preview = f.value > 0 ? BROWSE_FEE - couponDiscount({ kind: f.kind, value: Number(f.value) }) : BROWSE_FEE;
  return (
    <div className="space-y-6">
      <Card>
        <h2 className="text-lg font-bold">New coupon code</h2>
        <p className="text-sm text-slate-500">Works only on the company browsing plan ({inr(BROWSE_FEE)} / month), which companies need to post jobs and browse profiles. Each company can use a code once.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="block text-sm"><span className="font-semibold">Code</span>
            <input className="mt-1 w-full uppercase placeholder:normal-case" placeholder="e.g. LAUNCH50" maxLength={20} value={f.code} onChange={(e) => setF({ ...f, code: normCode(e.target.value) })} /></label>
          <label className="block text-sm"><span className="font-semibold">Discount</span>
            <div className="mt-1 flex gap-2">
              <select value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value as PlanCoupon["kind"] })}>
                <option value="pct">% off</option>
                <option value="flat">₹ off</option>
              </select>
              <input type="number" min={1} max={f.kind === "pct" ? 100 : BROWSE_FEE} className="w-full" value={f.value} onChange={(e) => setF({ ...f, value: Number(e.target.value) })} />
            </div></label>
          <label className="block text-sm"><span className="font-semibold">Last date (optional)</span>
            <input type="date" className="mt-1 w-full" min={today} value={f.validTill} onChange={(e) => setF({ ...f, validTill: e.target.value })} /></label>
          <label className="block text-sm"><span className="font-semibold">How many companies (0 = no limit)</span>
            <input type="number" min={0} className="mt-1 w-full" value={f.maxUses} onChange={(e) => setF({ ...f, maxUses: Number(e.target.value) })} /></label>
          <label className="block text-sm sm:col-span-2"><span className="font-semibold">Note for yourself (optional)</span>
            <input className="mt-1 w-full" placeholder="e.g. Launch offer for CA firms" maxLength={120} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></label>
        </div>
        <div className="mt-4 rounded-xl bg-amber-50 p-4 text-sm ring-1 ring-amber-200">
          <p><b>For one company:</b> makes a new random code with the discount above that works for <b>1 company only</b> and <b>expires in 7 days</b> (till {fmtDate(plusDays(today, 6))}). Once that company uses it, nobody else can.</p>
          <Button variant="gold" className="mt-3" disabled={busy} onClick={quick}>Make 1-week code for one company</Button>
          {made && (
            <div className="mt-3 flex flex-wrap items-center gap-3 rounded-lg bg-white p-3 ring-1 ring-amber-200">
              <span>Send this to the company: <b className="font-mono text-base">{made.code}</b> ({couponLabel(made)}, till {fmtDate(made.validTill)})</span>
              <span className="flex gap-3 text-xs font-semibold"><ShareButtons c={made} /></span>
            </div>
          )}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button disabled={busy} onClick={add}>Create code</Button>
          <span className="text-sm text-slate-600">Company pays <b>{inr(preview)}</b> instead of {inr(BROWSE_FEE)}{preview === 0 && " (free month)"}.</span>
          {msg && <span className={cx("text-sm", /created|deleted|Saved/.test(msg) ? "text-emerald-700" : "text-rose-600")}>{msg}</span>}
        </div>
      </Card>

      <Card className="overflow-x-auto">
        <h2 className="text-lg font-bold">Coupon codes ({list.length})</h2>
        {list.length === 0 ? <p className="mt-3 text-sm text-slate-500">No codes yet.</p> : (
          <table className="mt-4 w-full min-w-[720px] text-left text-sm">
            <thead><tr className="text-xs uppercase text-slate-500">{["Code", "Discount", "Company pays", "Last date", "Used", "Status", ""].map((h) => <th key={h} className="py-2 pr-3 font-semibold">{h}</th>)}</tr></thead>
            <tbody>
              {list.map((c) => {
                const used = usedBy(c.code);
                const expired = !!c.validTill && c.validTill < today;
                const full = c.maxUses > 0 && used.length >= c.maxUses;
                const status = !c.active ? "Off" : full ? (c.maxUses === 1 ? "Used" : "Fully used") : expired ? "Expired" : "Live";
                return (
                  <tr key={c.code} className="border-t border-slate-100 align-top">
                    <td className="py-2 pr-3"><b className="font-mono">{c.code}</b>{c.note && <span className="block text-xs text-slate-500">{c.note}</span>}</td>
                    <td className="py-2 pr-3">{couponLabel(c)}</td>
                    <td className="py-2 pr-3">{inr(BROWSE_FEE - couponDiscount(c))}</td>
                    <td className="py-2 pr-3">{c.validTill ? fmtDate(c.validTill) : "No end date"}</td>
                    <td className="py-2 pr-3">
                      {used.length}{c.maxUses > 0 ? ` / ${c.maxUses}` : ""}
                      {used.length > 0 && <span className="block text-xs text-slate-500">{used.map((p) => coName(p.companyId)).join(", ")}</span>}
                    </td>
                    <td className="py-2 pr-3"><span className={cx("rounded-full px-2 py-0.5 text-xs font-semibold", status === "Live" ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600")}>{status}</span></td>
                    <td className="py-2"><div className="flex flex-wrap gap-3 text-xs font-semibold">
                      {status === "Live" && <ShareButtons c={c} />}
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
