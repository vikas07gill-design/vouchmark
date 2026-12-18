"use client";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { COUPON_TYPES, COUPON_VALUE } from "@/lib/config";
import { fmtDate, inr, todayISO } from "@/lib/format";
import { JOIN_STEPS, type DocMeta, type Hiring } from "@/lib/types";
import { addDays } from "@/lib/engine";
import { DocChip, DocUpload } from "./Docs";
import { Button, cx } from "./ui";

/** Submitted → Employer Confirmed → Fee Settled & Coupon Issued */
export function JoinSteps({ h }: { h: Hiring }) {
  const j = h.joinClaim;
  if (!j) return null;
  const idx = JOIN_STEPS.indexOf(j.status);
  return (
    <div className="space-y-3">
      {j.status === "Not confirmed" ? (
        <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{h.company} did not confirm this joining{j.note ? `: "${j.note}"` : "."} Message them on the hiring card, or report again once you have joined.</p>
      ) : (
        <ol className="grid gap-2 sm:grid-cols-3">
          {JOIN_STEPS.map((s, i) => (
            <li key={s} className={cx("flex items-center gap-2 rounded-xl p-3 text-sm font-semibold", i <= idx ? "bg-emerald-50 text-emerald-900" : "bg-slate-50 text-slate-400")}>
              <span className={cx("grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs", i <= idx ? "bg-emerald-500 text-white" : "bg-slate-200")}>{i <= idx ? "✓" : i + 1}</span>
              {s}
            </li>
          ))}
        </ol>
      )}
      <p className="text-xs text-slate-500">
        {j.designation} · {inr(j.monthlySalary)} / month · joined {fmtDate(j.joiningDate)} · coupon: {j.coupon ?? "not chosen"}
      </p>
      {j.couponCode && (
        <div className="rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 p-4 text-white">
          <p className="text-xs font-semibold uppercase tracking-wide">Your {j.coupon?.toLowerCase()} coupon · {inr(j.couponValue ?? COUPON_VALUE)}</p>
          <p className="mt-1 font-mono text-2xl font-extrabold tracking-wider">{j.couponCode}</p>
          <p className="text-xs">Issued {j.issuedAt && fmtDate(j.issuedAt)}. Congratulations on your new job!</p>
        </div>
      )}
    </div>
  );
}

/** The candidate's "I Joined" form for one hiring card. */
export function IJoinedForm({ h, onDone }: { h: Hiring; onDone?: () => void }) {
  const { reportJoined, me, updateCandidate } = useStore();
  const [letter, setLetter] = useState<DocMeta>();
  const [f, setF] = useState({
    joiningDate: h.offer?.joiningDate ?? todayISO(),
    monthlySalary: h.offer?.monthlySalary ?? 0,
    designation: h.offer?.designation ?? h.role,
    coupon: "Movie" as "Movie" | "Food",
  });
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="space-y-1 text-sm">Joining date<input type="date" className="w-full" value={f.joiningDate} onChange={(e) => setF({ ...f, joiningDate: e.target.value })} /></label>
        <label className="space-y-1 text-sm">Monthly salary (₹)<input type="number" className="w-full" value={f.monthlySalary || ""} onChange={(e) => setF({ ...f, monthlySalary: Number(e.target.value) })} /></label>
        <label className="space-y-1 text-sm">Designation<input className="w-full" value={f.designation} onChange={(e) => setF({ ...f, designation: e.target.value })} /></label>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span>Joining letter (optional):</span>
        {letter ? <DocChip m={letter} onRemove={() => setLetter(undefined)} /> : <DocUpload kind="joining" label="Upload joining letter" onUploaded={setLetter} />}
      </div>
      <CouponPick value={f.coupon} onChange={(coupon) => setF({ ...f, coupon })} />
      <Button variant="gold" disabled={!f.joiningDate || !f.monthlySalary} onClick={() => {
        if (letter && me) {
          // Keep the letter in My Documents, shared with this company for 30 days.
          const r = me.resume ?? { summary: "", education: [], jobs: [], certifications: [], languages: [], docs: {} };
          const m: DocMeta = { ...letter, private: true, shares: [{ companyId: h.companyId, company: h.company, until: addDays(todayISO(), 29) }] };
          updateCandidate(me.id, { resume: { ...r, docs: { ...r.docs, [m.id]: m } } });
        }
        reportJoined(h.id, { ...f, letterDocId: letter?.id });
        onDone?.();
      }}>I Joined {h.company}</Button>
      <p className="text-xs text-slate-500">{h.company} confirms your joining. Once their joining fee is settled, your {inr(COUPON_VALUE)} coupon appears here.</p>
    </div>
  );
}

export function CouponPick({ value, onChange }: { value?: "Movie" | "Food"; onChange: (v: "Movie" | "Food") => void }) {
  return (
    <div>
      <p className="mb-1 text-sm">Pick your reward</p>
      <div className="flex gap-2">
        {COUPON_TYPES.map((t) => (
          <button key={t} type="button" onClick={() => onChange(t)}
            className={cx("rounded-full px-4 py-2 text-sm font-semibold ring-1", value === t ? "bg-slate-900 text-white ring-slate-900" : "bg-white ring-slate-300")}>
            {t === "Movie" ? "🎬 Movie coupon" : "🍔 Food coupon"}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Dashboard card: report joining, follow the coupon status. */
export function IJoinedCard() {
  const { db, me, reportJoined } = useStore();
  const [pick, setPick] = useState("");
  if (!me) return null;
  const mine = db.hirings.filter((h) => h.candidateId === me.id);
  const tracked = mine.filter((h) => h.joinClaim && h.joinClaim.status !== "Not confirmed");
  const eligible = mine.filter((h) => !["Applied", "Not selected", "Withdrawn"].includes(h.stage) && (!h.joinClaim || h.joinClaim.status === "Not confirmed"));
  const rejected = mine.filter((h) => h.joinClaim?.status === "Not confirmed");
  if (!tracked.length && !eligible.length && !rejected.length) return null;
  const chosen = eligible.find((h) => h.id === pick) ?? (eligible.length === 1 ? eligible[0] : undefined);
  return (
    <details open={tracked.length > 0} className="rise group rounded-3xl bg-white shadow-[0_8px_24px_-16px_rgba(15,23,42,.35)] ring-1 ring-slate-200">
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-5 py-3 [&::-webkit-details-marker]:hidden">
        <h2 className="flex-1 text-base font-bold sm:text-lg">I Joined 🎉</h2>
        <span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">{tracked.length ? "Coupon status" : `Get a ${inr(COUPON_VALUE)} coupon`}</span>
        <span className="shrink-0 text-slate-400 transition-transform group-open:rotate-180">▾</span>
      </summary>
      <div className="space-y-4 px-5 pb-5">
      <div>
        <p className="text-sm text-slate-600">Joined a company you met here? Tell us. When the company confirms and settles its joining fee, you get a free movie or food coupon.</p>
      </div>
      {tracked.map((h) => (
        <div key={h.id} className="space-y-2 rounded-2xl border border-slate-200 p-4">
          <p className="font-semibold">{h.company}</p>
          <JoinSteps h={h} />
          {!h.joinClaim!.couponCode && !h.joinClaim!.coupon && <CouponPick onChange={(coupon) => reportJoined(h.id, { ...h.joinClaim!, coupon })} />}
        </div>
      ))}
      {rejected.map((h) => <div key={h.id} className="rounded-2xl border border-rose-200 p-4"><p className="font-semibold">{h.company}</p><JoinSteps h={h} /></div>)}
      {eligible.length > 0 && (
        <div className="space-y-3 rounded-2xl bg-slate-50 p-4">
          {eligible.length > 1 && (
            <label className="block space-y-1 text-sm">Which company?
              <select className="w-full" value={chosen?.id ?? ""} onChange={(e) => setPick(e.target.value)}>
                <option value="">Choose a company</option>
                {eligible.map((h) => <option key={h.id} value={h.id}>{h.company} · {h.role}</option>)}
              </select>
            </label>
          )}
          {chosen ? <IJoinedForm key={chosen.id} h={chosen} /> : <p className="text-sm text-slate-500">Choose the company you joined.</p>}
        </div>
      )}
      </div>
    </details>
  );
}
