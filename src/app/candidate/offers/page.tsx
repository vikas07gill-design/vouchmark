"use client";
import { useStore } from "@/lib/store";
import type { MoneyOffer } from "@/lib/config";
import { BRAND } from "@/lib/config";
import { Card, PageHeader, cx } from "@/components/ui";

const ICON: Record<MoneyOffer["id"], string> = { account: "🏦", card: "💳", health: "🩺" };

export default function Offers() {
  const { ready, me, db, updateCandidate } = useStore();
  if (!ready || !me) return null;
  const notify = me.moneyNotify ?? [];
  const toggle = (id: MoneyOffer["id"]) =>
    updateCandidate(me.id, { moneyNotify: notify.includes(id) ? notify.filter((x) => x !== id) : [...notify, id] });

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Job seeker" title="Offers for you"
        sub={`Bank accounts, credit cards and health insurance from ${BRAND}'s partner banks and insurers. More partners are on the way.`} />

      <div className="grid gap-6 md:grid-cols-3">
        {db.moneyOffers.map((o) => (
          <Card key={o.id} className="flex flex-col gap-3">
            <div className="flex items-start justify-between gap-2">
              <span className="text-3xl">{ICON[o.id]}</span>
              <span className={cx("rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1",
                o.live ? "bg-emerald-50 text-emerald-800 ring-emerald-200" : "bg-amber-50 text-amber-800 ring-amber-200")}>
                {o.live ? "Live" : "Coming soon"}
              </span>
            </div>
            <div>
              <h2 className="text-lg font-bold">{o.title}</h2>
              {o.live && o.partner && <p className="text-sm font-semibold text-slate-700">with {o.partner}</p>}
            </div>
            <p className="flex-1 text-sm text-slate-600">{o.blurb}</p>
            {o.live ? (
              <>
                <a href={`/api/offer/${o.id}`} target="_blank" rel="noopener noreferrer sponsored"
                  className="inline-flex items-center justify-center press rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800">
                  Apply on {o.partner}&apos;s site ↗
                </a>
                <p className="text-xs text-slate-500">You apply directly with {o.partner}, who decides approval. {BRAND} may earn a commission. We never share your documents or salary.</p>
              </>
            ) : (
              <>
                <button onClick={() => toggle(o.id)}
                  className={cx("rounded-full px-4 py-2 text-sm font-semibold ring-1", notify.includes(o.id) ? "bg-emerald-50 text-emerald-800 ring-emerald-200" : "bg-white text-slate-900 ring-slate-300 hover:bg-slate-50")}>
                  {notify.includes(o.id) ? "✓ We'll tell you when it's live" : "Notify me when it's live"}
                </button>
                <p className="text-xs text-slate-500">We&apos;re finalising the partner agreement. You&apos;ll get a notification here.</p>
              </>
            )}
          </Card>
        ))}
      </div>

      <Card className="text-sm text-slate-600">
        <p><b>Stay safe:</b> {BRAND} and its partners will never ask for your OTP, CVV, card PIN or netbanking password. Approval and limits are decided by the bank or insurer, not by {BRAND}.</p>
      </Card>
    </div>
  );
}
