"use client";
import Link from "next/link";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { UNLOCK_DAYS, joiningFeeLabel, unlockFeeFor, FREE_NOW } from "@/lib/config";
import { inr, priceTag } from "@/lib/format";
import type { ProfileStatus } from "@/lib/types";
import { Button, Card } from "./ui";

type Who = { id: string; status: ProfileStatus; displayName: string };

/** Pay (nothing while FREE_NOW is on; otherwise ₹299 (verified) or ₹99 (unverified)) to see mobile number and email for 30 days. */
export function UnlockDialog({ c, onClose }: { c: Who; onClose: () => void }) {
  const { unlock, db, pendingPay } = useStore();
  const open = pendingPay("unlock", [c.id]);
  const [agree, setAgree] = useState(false);
  const fee = unlockFeeFor(c.status);
  const verified = c.status === "Tested";
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/50 p-4" onClick={onClose}>
      <Card className="w-full max-w-md">
        <div onClick={(e) => e.stopPropagation()} className="space-y-4">
          <h2 className="text-lg font-semibold">Unlock {c.displayName}</h2>
          <div className="space-y-1 rounded-xl bg-slate-50 p-4 text-sm">
            <div className="flex justify-between"><span>{verified ? "Verified profile unlock" : "Unverified profile unlock"}</span><b>{priceTag(fee)}</b></div>
            <div className="flex justify-between text-slate-500"><span>Shows</span><span>Mobile number and email ID</span></div>
            <div className="flex justify-between text-slate-500"><span>Stays open for</span><span>{UNLOCK_DAYS} days</span></div>
          </div>
          {!verified && <UnverifiedNote />}
          <label className="flex items-start gap-2 text-sm font-normal">
            <input type="checkbox" className="mt-1" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
            I agree to keep these details private, to hire through the platform, and to pay the joining fee ({joiningFeeLabel(db.joiningFee)}) if this person joins us.
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={onClose}>Cancel</Button>
            <Button variant="gold" disabled={(!agree && !open) || (!FREE_NOW && !db.upiPay)} onClick={() => { unlock(c.id); onClose(); }}>{open ? "Payment pending · Enter UTR" : fee > 0 ? `Pay ${inr(fee)}` : "Unlock free"}</Button>
          </div>
          <p className="text-xs text-slate-500">{FREE_NOW ? "Unlocking is free right now." : db.upiPay ? "You pay by UPI. Contacts open as soon as we see the payment." : "Payments are not open yet, so unlocks can't be bought right now. Please write to support@careerchinta.com."} See all unlocks in <Link href="/employer/billing-and-unlocks" className="underline">Plan &amp; unlocks</Link>.</p>
        </div>
      </Card>
    </div>
  );
}

export function UnverifiedNote({ className = "" }: { className?: string }) {
  return (
    <p className={`rounded-xl bg-amber-50 p-3 text-xs text-amber-900 ring-1 ring-amber-200 ${className}`}>
      <b>Unverified / Untested:</b> skills, experience and salary on this profile are self-declared. They have not been checked in a live observation interview yet.
    </p>
  );
}
