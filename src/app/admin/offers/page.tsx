"use client";
import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import type { MoneyOffer } from "@/lib/config";
import { fmtDate } from "@/lib/format";
import { Button, Card, PageHeader, cx } from "@/components/ui";

// Owner: bank, card and insurance offers. Each stays "Coming soon" for job seekers until turned live here.
export default function OwnerOffers() {
  const { ready, db, setMoneyOffers } = useStore();
  const [rows, setRows] = useState<MoneyOffer[]>(db.moneyOffers);
  const [msg, setMsg] = useState("");
  useEffect(() => { setRows(db.moneyOffers); }, [db.moneyOffers]);
  if (!ready) return null;

  const waiting = (id: MoneyOffer["id"]) => db.candidates.filter((c) => c.moneyNotify?.includes(id)).length;
  const patch = (id: MoneyOffer["id"], p: Partial<MoneyOffer>) => setRows(rows.map((r) => (r.id === id ? { ...r, ...p } : r)));
  const save = async () => { setMsg("Saving…"); const err = await setMoneyOffers(rows); setMsg(err ?? "Saved."); };

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Owner" title="Offers for job seekers"
        sub="Salary accounts, credit cards and health insurance. Job seekers see each one as Coming soon until you turn it live." />

      <Card className="text-sm text-slate-600">
        <p><b>Turn an offer live only after the agreement with the bank or insurer is signed.</b> Add the partner name and the link they (or your affiliate network) gave you. Job seekers who asked to be told get a notification the day it goes live.</p>
        <p className="mt-1">Health insurance: earning commission per policy needs an IRDAI-licensed partner set-up. Get legal advice before agreeing to per-policy payments.</p>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        {rows.map((o) => (
          <Card key={o.id} className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-bold">{o.title}</h2>
              <span className={cx("rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1", o.live ? "bg-emerald-50 text-emerald-800 ring-emerald-200" : "bg-amber-50 text-amber-800 ring-amber-200")}>
                {o.live ? `Live${o.liveAt ? ` since ${fmtDate(o.liveAt)}` : ""}` : "Coming soon"}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-center text-xs">
              <div className="rounded-2xl bg-slate-50 p-2"><b className="block text-lg">{waiting(o.id)}</b>waiting to be told</div>
              <div className="rounded-2xl bg-slate-50 p-2"><b className="block text-lg">{db.offerClicks?.[o.id] ?? 0}</b>clicks to partner</div>
            </div>
            <label className="block text-xs font-semibold">Title
              <input className="mt-1 w-full" value={o.title} onChange={(e) => patch(o.id, { title: e.target.value })} />
            </label>
            <label className="block text-xs font-semibold">Short description
              <textarea className="mt-1 w-full" rows={3} value={o.blurb} onChange={(e) => patch(o.id, { blurb: e.target.value })} />
            </label>
            <label className="block text-xs font-semibold">Partner (bank or insurer)
              <input className="mt-1 w-full" placeholder="e.g. the bank's name" value={o.partner} onChange={(e) => patch(o.id, { partner: e.target.value })} />
            </label>
            <label className="block text-xs font-semibold">Partner or affiliate link
              <input className="mt-1 w-full" placeholder="https://" value={o.link} onChange={(e) => patch(o.id, { link: e.target.value })} />
            </label>
            <label className="flex items-center gap-2 text-sm font-semibold">
              <input type="checkbox" checked={o.live} onChange={(e) => patch(o.id, { live: e.target.checked })} />
              Live (agreement signed)
            </label>
          </Card>
        ))}
      </div>
      <div className="flex items-center gap-3">
        <Button onClick={save}>Save offers</Button>
        {msg && <span className="text-sm text-slate-600">{msg}</span>}
      </div>
    </div>
  );
}
