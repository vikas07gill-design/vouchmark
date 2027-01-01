"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { Seminar } from "./types";
import type { Candidate, Company, CourseId, Evaluation, GapItem, Hiring, InterviewSlot, Offer, Requirement, Role, ShortlistEntry } from "./types";
import { applyAction, canUnlock, companyAccess, Denied, makeCtx, unlockActive, unlockEnd, type Access, type ActionName, type Actions } from "./engine";
import { DAILY_INTERVIEW_CAP, DEFAULT_JOINING_FEE, DEFAULT_MONEY_OFFERS, FREE_NOW, type JoiningFee, type MoneyOffer, type PlanCoupon, type TaxSetting } from "./config";
import { todayISO } from "./format";
import type { View } from "./view";
import type { PayRequest } from "./types";
import { UpiPayDialog } from "@/components/UpiPayDialog";
import { CheckoutDialog, type Quote } from "@/components/CheckoutDialog";

// The data lives on the server. This store fetches what the logged-in person may see,
// and sends every change to /api/act, where the same rules run again and decide.

/** undefined = done at once; "pending" = the UPI payment window is open; any other text is an error. */
export type PayResult = string | undefined;

type Store = {
  ready: boolean;
  db: View;
  role?: Role;
  me?: Candidate;
  company?: Company;
  /** active = can unlock and post; pending = awaiting owner approval; expired = plan ended */
  companyAccess?: Access;
  /** This company may pay to unlock this person (has a plan, or the person applied to its job). */
  canUnlock: (candidateId: string) => boolean;
  myShortlist: ShortlistEntry[];
  /** Demo one-tap login (sample accounts) or, for the owner, reload after the passcode page. */
  login: (role: Role, id?: string) => Promise<boolean>;
  logout: () => Promise<void>;
  /** target is a 10-digit mobile number or an email address */
  requestOtp: (target: string) => Promise<{ ok: boolean; error?: string; demoCode?: string; sent?: boolean }>;
  verifyOtp: (target: string, code: string, side: "job" | "hire") => Promise<{ ok: boolean; error?: string; isNew?: boolean }>;
  createCompany: (c: Actions["createCompany"][0]) => string | undefined;
  setDemoMode: (on: boolean) => Promise<string | undefined>;
  refresh: () => Promise<void>;
  error: string;
  clearError: () => void;
  /** Apply and wait for the server. True only once the application is saved; otherwise the error banner shows why. */
  sendApplication: (reqId: string) => Promise<boolean>;
  acceptApplication: (hid: string) => void;
  declineApplication: (hid: string) => void;
  markPaid: (pid: string) => void;
  remind: (pid: string) => void;
  approveCompany: (cid: string) => void;
  /** Owner: message people (bell + email). Returns how many got it. */
  sendNotice: (...a: Actions["sendNotice"]) => number | undefined;
  updateCompany: (...a: Actions["updateCompany"]) => void;
  slotsUsed: (date: string) => number;
  slotTaken: (date: string, time: string) => boolean;
  createCandidate: (c: Actions["createCandidate"][0]) => string | undefined;
  updateCandidate: (id: string, patch: Partial<Candidate>) => void;
  bookSlot: (id: string, date: string, time: string) => { ok: boolean; reason?: string };
  requestVerification: (id: string) => void;
  publishEvaluation: (id: string, ev: Evaluation, gaps: CourseId[]) => void;
  setGapMode: (id: string, courseId: CourseId, mode: GapItem["mode"]) => void;
  requestRetest: (id: string) => void;
  toggleShortlist: (id: string) => void;
  unlock: (id: string) => void;
  /** Pay an open invoice (e.g. a joining fee) by UPI. */
  payInvoice: (pid: string) => Promise<PayResult>;
  /** Show the UPI payment window again for a request that is still open (UTR box first: "already paid?"). */
  openPayRequest: (r: PayRequest) => void;
  /** An open UPI payment (not paid yet, or UTR not given) for this purchase, if any. Coupon codes don't matter. */
  pendingPay: (name: ActionName | "payInvoice", args: unknown[]) => PayRequest | undefined;
  setUpiPay: (u: { upiId: string; payee: string; on: boolean }) => Promise<string | undefined>;
  decidePayRequest: (id: string, approve: boolean, note?: string) => Promise<string | undefined>;
  /** Owner: note a bank reference (UTR) on a UPI payment, or on an unpaid invoice (invoice: true). */
  addPayRef: (id: string, utr: string, invoice?: boolean) => Promise<string | undefined>;
  /** Buy (or extend) the browsing plan, optionally with a discount code. Returns an error message, if any. */
  /** undefined = done, "pending" = UPI payment window opened, otherwise an error message. */
  /** Opens checkout for the plan (coupon box, GST, then pay). */
  buyPlan: () => Promise<PayResult>;
  /** Check a discount code before buying. */
  /** Owner: GST setting. */
  setTax: (t: TaxSetting) => Promise<string | undefined>;
  setPlanCoupons: (list: PlanCoupon[]) => Promise<string | undefined>;
  reportJoined: (hid: string, info: Actions["reportJoined"][1]) => void;
  rejectJoinClaim: (hid: string, note: string) => void;
  setJoiningFee: (f: JoiningFee) => Promise<string | undefined>;
  /** Owner: where alerts are emailed (comma separated). Saving also sends a test email. */
  setAlertEmails: (list: string) => Promise<string | undefined>;
  setMoneyOffers: (offers: MoneyOffer[]) => Promise<string | undefined>;
  /** Last day the unlock for this candidate stays open, if unlocked. */
  unlockUntil: (id: string) => string | undefined;
  markHired: (id: string) => void;
  isUnlocked: (id: string) => boolean;
  shortlistEntry: (id: string) => ShortlistEntry | undefined;
  signOutCandidate: () => Promise<void>;
  signInAs: (id: string) => Promise<boolean>;
  addRequirement: (r: Omit<Requirement, "id" | "createdAt">) => void;
  // hiring tracker
  hiringFor: (candidateId: string) => Hiring | undefined;
  proposeSlots: (hid: string, slots: Omit<InterviewSlot, "id" | "round" | "status">[]) => void;
  pickSlot: (hid: string, slotId: string) => void;
  askOtherTime: (hid: string, note: string) => void;
  markResult: (hid: string, outcome: NonNullable<Hiring["result"]>["outcome"], note: string) => void;
  sendOffer: (hid: string, offer: Offer) => void;
  answerOffer: (hid: string, accept: boolean, note?: string) => void;
  shareDocs: (hid: string) => void;
  confirmJoined: (hid: string, ref: string, by?: "company" | "candidate") => void;
  sendMessage: (hid: string, from: "company" | "candidate", text: string) => void;
  // training
  enroll: (courseId: CourseId) => void;
  lessonDone: (courseId: CourseId, lesson?: number) => void;
  toggleSeminar: (seminarId: string) => void;
  addSeminar: (s: Omit<Seminar, "id" | "registered" | "attended">) => void;
  /** Counts attendance and returns the meeting link (or an error message in error). */
  joinSeminar: (seminarId: string) => Promise<{ link?: string; error?: string }>;
  updateSeminar: (...a: Actions["updateSeminar"]) => void;
  setAttendance: (...a: Actions["setAttendance"]) => void;
  /** Owner: YouTube links for each lesson of a course. */
  setCourseVideos: (courseId: CourseId, links: string[]) => Promise<string | undefined>;
  reset: () => Promise<void>;
  clearAll: () => Promise<string | undefined>;
};

const Ctx = createContext<Store | null>(null);

const EMPTY: View = {
  version: 0, requirements: [], candidates: [], shortlist: [], hirings: [], companies: [], payments: [], seminars: [], enrollments: [],
  demoMode: false, demoAccounts: [], market: [], slotsBooked: [], storage: "file", joiningFee: DEFAULT_JOINING_FEE, moneyOffers: DEFAULT_MONEY_OFFERS, courseMedia: {}, coursesReady: [],
};
const nonce = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => (b % 36).toString(36)).join("") + Date.now().toString(36).slice(-4);
const post = async (url: string, body?: unknown) => {
  const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body ?? {}) });
  return (await r.json().catch(() => ({ ok: false, error: "Network error. Please try again." }))) as { ok: boolean; error?: string; view?: View; [k: string]: unknown };
};

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<View>(EMPTY);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const latest = useRef(db);
  latest.current = db;
  const chain = useRef<Promise<unknown>>(Promise.resolve());
  const seq = useRef(0);

  const refresh = useCallback(async () => {
    const r = await fetch("/api/state", { cache: "no-store" }).then((x) => x.json()).catch(() => undefined);
    if (r) { setDb(r as View); latest.current = r as View; }
    setReady(true);
  }, []);
  useEffect(() => { refresh(); }, [refresh]);

  /** Run an action: show the result at once, then keep whatever the server decides. */
  const run = useCallback(<N extends ActionName>(name: N, ...args: Actions[N]): unknown => {
    const v = latest.current;
    const n = nonce();
    let value: unknown;
    try {
      const ctx = makeCtx({ role: v.session?.role, id: v.session?.id, phone: v.pendingPhone, email: v.pendingEmail, demo: v.demoMode, joiningFee: v.joiningFee }, n);
      const r = applyAction(v, ctx, name, args);
      value = r.value;
      const next = { ...v, ...r.db };
      latest.current = next;
      setDb(next);
    } catch (e) {
      setError(e instanceof Denied ? e.message : "Something went wrong.");
      return undefined;
    }
    const my = ++seq.current;
    chain.current = chain.current.then(async () => {
      const res = await post("/api/act", { name, args, nonce: n });
      if (!res.ok) setError(res.error ?? "Something went wrong.");
      const val = res.value as { ok?: boolean; reason?: string } | undefined;
      if (val && typeof val === "object" && val.ok === false) setError(val.reason ?? "Not possible.");
      if (res.view && my === seq.current) { latest.current = res.view; setDb(res.view); }
    });
    return value;
  }, []);

  const withView = useCallback(async (p: Promise<{ ok: boolean; error?: string; view?: View; value?: unknown }>) => {
    const res = await p;
    if (res.view) { latest.current = res.view; setDb(res.view); }
    return res;
  }, []);

  // ---- UPI payments: pay to the owner's UPI ID; access opens once the money shows in the bank statement ----
  const [paying, setPaying] = useState<{ request: PayRequest; upi: { upiId: string; payee: string }; resumed?: boolean }>();
  /** The open request for the same thing (same item; any coupon code), so a customer who paid but closed the window isn't asked to pay again. */
  const pendingFor = useCallback((name: ActionName | "payInvoice", args: unknown[]) =>
    (FREE_NOW && name !== "payInvoice" ? [] : latest.current.payRequests ?? []).find((r) => r.status === "awaiting" && r.name === name && args.every((a, i) => JSON.stringify(r.args[i]) === JSON.stringify(a))), []);
  /** Pay for something now (args carry the coupon code last, if any). */
  const payNow = useCallback(async (name: ActionName | "payInvoice", args: unknown[]): Promise<PayResult> => {
    if (latest.current.upiPay) {
      const r = await post("/api/pay/start", { name, args });
      if (!r.ok) return r.error ?? "Something went wrong.";
      if (r.request) { setPaying({ request: r.request as PayRequest, upi: r.upi as { upiId: string; payee: string } }); return "pending"; }
    } else if (name === "payInvoice") return "UPI payments are not switched on yet.";
    // Free (e.g. a 100% code, or nothing to pay) or UPI off: the server decides.
    const res = await withView(post("/api/act", { name, args, nonce: nonce() }));
    return res.ok ? undefined : res.error ?? "Something went wrong.";
  }, [withView]);

  // ---- Checkout: every purchase shows its price, a coupon box and GST before paying ----
  const [checkout, setCheckout] = useState<{ name: ActionName | "payInvoice"; args: unknown[]; code?: string; quote: Quote; resolve: (r: PayResult) => void }>();
  const quote = useCallback(async (name: ActionName | "payInvoice", args: unknown[]) =>
    (await post("/api/pay/quote", { name, args })) as { ok: boolean; error?: string; quote?: Quote }, []);
  const pay = useCallback(async (name: ActionName | "payInvoice", args: unknown[]): Promise<PayResult> => {
    const open = latest.current.upiPay && pendingFor(name, args);
    if (open) { setPaying({ request: open, upi: latest.current.upiPay!, resumed: true }); return "pending"; }
    const q = await quote(name, args);
    if (!q.ok || !q.quote) { const m = q.error ?? "Something went wrong."; setError(m); return m; }
    if (!q.quote.charge) {
      const err = await payNow(name, args);
      if (err && err !== "pending") setError(err);
      return err;
    }
    return new Promise<PayResult>((resolve) => setCheckout({ name, args, quote: q.quote!, resolve }));
  }, [quote, payNow, pendingFor]);

  const store = useMemo<Store>(() => {
    const role = db.session?.role;
    const co = role === "company" ? db.companies.find((c) => c.id === db.session?.id) : undefined;
    const access = companyAccess(co, todayISO());
    const mine = role === "owner" ? db.shortlist : db.shortlist.filter((s) => s.companyId === co?.id);
    const entry = (id: string) => mine.find((s) => s.candidateId === id);
    const slotsUsed = (date: string) => db.slotsBooked.filter((s) => s.date === date).length;
    const slotTaken = (date: string, time: string) => db.slotsBooked.some((s) => s.date === date && s.time === time);
    const demoLogin = async (r: Role, id?: string) => {
      if (r === "owner") { await refresh(); return latest.current.session?.role === "owner"; }
      const res = await withView(post("/api/auth/demo", { role: r, id }));
      if (!res.ok) setError(res.error ?? "Couldn't log in.");
      return res.ok;
    };
    return {
      ready, db, error, clearError: () => setError(""), refresh,
      role,
      me: role === "candidate" ? db.candidates.find((c) => c.id === db.session?.id) : undefined,
      company: co,
      companyAccess: access,
      canUnlock: (id) => canUnlock(db, co, id, todayISO()),
      myShortlist: mine,
      login: demoLogin,
      logout: async () => { await withView(post("/api/auth/logout")); },
      requestOtp: async (t) => (await post("/api/auth/otp/request", t.includes("@") ? { email: t } : { phone: t })) as Awaited<ReturnType<Store["requestOtp"]>>,
      verifyOtp: async (t, code, side) => (await withView(post("/api/auth/otp/verify", { ...(t.includes("@") ? { email: t } : { phone: t }), code, side }))) as Awaited<ReturnType<Store["verifyOtp"]>>,
      setDemoMode: async (on) => { const r = await withView(post("/api/admin/settings", { demoMode: on })); return r.ok ? undefined : r.error; },
      slotsUsed,
      slotTaken,
      createCandidate: (input) => run("createCandidate", input) as string | undefined,
      createCompany: (input) => run("createCompany", input) as string | undefined,
      updateCandidate: (id, patch) => { run("updateCandidate", id, patch); },
      bookSlot: (id, date, time) => {
        if (slotsUsed(date) >= DAILY_INTERVIEW_CAP) return { ok: false, reason: "All interview slots for this day are taken." };
        if (slotTaken(date, time)) return { ok: false, reason: "That time is already booked." };
        return (run("bookSlot", id, date, time) as { ok: boolean; reason?: string } | undefined) ?? { ok: false, reason: "Not possible." };
      },
      requestVerification: (id) => { run("requestVerification", id); },
      publishEvaluation: (id, ev, gaps) => { run("publishEvaluation", id, ev, gaps); },
      setGapMode: (id, courseId, mode) => { run("setGapMode", id, courseId, mode); },
      requestRetest: (id) => { run("requestRetest", id); },
      toggleShortlist: (id) => { run("toggleShortlist", id); },
      unlock: (id) => { void pay("unlock", [id]); },
      payInvoice: (pid) => pay("payInvoice", [pid]),
      openPayRequest: (r) => { if (db.upiPay) setPaying({ request: r, upi: db.upiPay, resumed: true }); },
      pendingPay: (name, args) => (db.upiPay && !(FREE_NOW && name !== "payInvoice") ? (db.payRequests ?? []).find((r) => r.status === "awaiting" && r.name === name && args.every((a, i) => JSON.stringify(r.args[i]) === JSON.stringify(a))) : undefined),
      setUpiPay: async (u) => { const r = await withView(post("/api/admin/settings", { upiPay: u })); return r.ok ? undefined : r.error; },
      addPayRef: async (id, utr, invoice) => { const r = await withView(post("/api/admin/pay-requests", invoice ? { invoiceId: id, utr } : { id, utr })); return r.ok ? undefined : r.error ?? "Something went wrong."; },
      decidePayRequest: async (id, approve, note) => { const r = await withView(post("/api/admin/pay-requests", { id, approve, note })); return r.ok ? undefined : r.error ?? "Something went wrong."; },
      buyPlan: () => pay("buyPlan", []),
      setTax: async (t) => { const r = await withView(post("/api/admin/settings", { tax: t })); return r.ok ? undefined : r.error; },
      setPlanCoupons: async (list) => { const r = await withView(post("/api/admin/settings", { planCoupons: list })); return r.ok ? undefined : r.error; },
      reportJoined: (hid, info) => { run("reportJoined", hid, info); },
      rejectJoinClaim: (hid, note) => { run("rejectJoinClaim", hid, note); },
      setMoneyOffers: async (offers) => { const r = await withView(post("/api/admin/settings", { moneyOffers: offers })); return r.ok ? undefined : r.error; },
      setJoiningFee: async (f) => { const r = await withView(post("/api/admin/settings", { joiningFee: f })); return r.ok ? undefined : r.error; },
      setAlertEmails: async (list) => { const r = await withView(post("/api/admin/settings", { alertEmails: list })); return r.ok ? undefined : r.error; },
      unlockUntil: (id) => { const e = entry(id); return e && e.status === "Unlocked" ? unlockEnd(e) : undefined; },
      markHired: (id) => { run("markHired", id); },
      isUnlocked: (id) => {
        if (role === "owner") return true;
        return unlockActive(entry(id), todayISO());
      },
      shortlistEntry: entry,
      signOutCandidate: async () => { await withView(post("/api/auth/logout")); },
      signInAs: (id) => demoLogin("candidate", id),
      addRequirement: (r) => { run("addRequirement", r); },
      sendApplication: async (reqId) => {
        const res = await withView(post("/api/act", { name: "applyToJob", args: [reqId], nonce: nonce() }).catch(() => ({ ok: false, error: "Network error. Please try again." })));
        if (!res.ok) setError(res.error ?? "Something went wrong.");
        return res.ok;
      },
      acceptApplication: (hid) => { void pay("acceptApplication", [hid]); },
      declineApplication: (hid) => { run("declineApplication", hid); },
      markPaid: (pid) => { run("markPaid", pid); },
      remind: (pid) => { run("remind", pid); },
      approveCompany: (cid) => { run("approveCompany", cid); },
      sendNotice: (targets, subject, text) => run("sendNotice", targets, subject, text) as number | undefined,
      updateCompany: (cid, patch) => { run("updateCompany", cid, patch); },
      hiringFor: (cid) => db.hirings.find((h) => h.candidateId === cid && (role === "owner" || h.companyId === co?.id)),
      proposeSlots: (hid, slots) => { run("proposeSlots", hid, slots); },
      pickSlot: (hid, slotId) => { run("pickSlot", hid, slotId); },
      askOtherTime: (hid, note) => { run("askOtherTime", hid, note); },
      markResult: (hid, outcome, note) => { run("markResult", hid, outcome, note); },
      sendOffer: (hid, offer) => { run("sendOffer", hid, offer); },
      answerOffer: (hid, accept, note) => { run("answerOffer", hid, accept, note); },
      shareDocs: (hid) => { run("shareDocs", hid); },
      confirmJoined: (hid, ref, by) => { run("confirmJoined", hid, ref, by); },
      sendMessage: (hid, from, text) => { run("sendMessage", hid, from, text); },
      enroll: (courseId) => { void pay("enroll", [courseId]); },
      lessonDone: (courseId, lesson) => { run("lessonDone", courseId, lesson); },
      joinSeminar: async (sid) => {
        const r = await withView(post("/api/act", { name: "joinSeminar", args: [sid], nonce: nonce() }));
        if (r.ok && typeof r.value === "string") return { link: r.value };
        setError(r.error ?? "Something went wrong.");
        return { error: r.error ?? "Something went wrong." };
      },
      updateSeminar: (...a) => { run("updateSeminar", ...a); },
      setAttendance: (...a) => { run("setAttendance", ...a); },
      setCourseVideos: async (courseId, links) => { const r = await withView(post("/api/admin/settings", { courseVideos: { courseId, links } })); return r.ok ? undefined : r.error; },
      toggleSeminar: (sid) => { void pay("toggleSeminar", [sid]); },
      addSeminar: (sm) => { run("addSeminar", sm); },
      clearAll: async () => { const r = await withView(post("/api/admin/clear", { confirm: "CLEAR" })); return r.ok ? undefined : r.error ?? "Couldn't clear data."; },
      reset: async () => { const r = await withView(post("/api/admin/reset")); if (!r.ok) setError(r.error ?? "Couldn't reset."); },
    };
  }, [db, ready, error, refresh, run, withView, pay]);

  return (
    <Ctx.Provider value={store}>
      {children}
      {checkout && (
        <CheckoutDialog
          quote={checkout.quote}
          upiOn={!!db.upiPay}
          onClose={() => { checkout.resolve("cancelled"); setCheckout(undefined); }}
          onApply={async (code) => {
            const q = await quote(checkout.name, [...checkout.args, code]);
            if (!q.ok || !q.quote) return q.error ?? "This code is not valid.";
            setCheckout({ ...checkout, code, quote: q.quote });
            return undefined;
          }}
          onRemove={async () => {
            const q = await quote(checkout.name, checkout.args);
            if (q.ok && q.quote) setCheckout({ ...checkout, code: undefined, quote: q.quote });
          }}
          onPay={async () => {
            const err = await payNow(checkout.name, checkout.code ? [...checkout.args, checkout.code] : checkout.args);
            if (err && err !== "pending") return err;
            checkout.resolve(err);
            setCheckout(undefined);
            return undefined;
          }}
        />
      )}
      {paying && (
        <UpiPayDialog
          request={db.payRequests?.find((r) => r.id === paying.request.id) ?? paying.request}
          upi={paying.upi}
          resumed={paying.resumed}
          onClose={() => setPaying(undefined)}
          onUtr={async (utr) => {
            const r = await withView(post("/api/pay/utr", { id: paying.request.id, utr }));
            if (!r.ok) return r.error ?? "Something went wrong.";
            setPaying({ ...paying, request: (r as { request?: PayRequest }).request ?? paying.request });
            return undefined;
          }}
        />
      )}
      {error && (
        <div role="alert" className="fixed inset-x-0 bottom-4 z-50 mx-auto flex w-fit max-w-[92vw] items-center gap-3 rounded-2xl bg-rose-600 px-4 py-3 text-sm font-semibold text-white shadow-xl">
          {error}
          <button onClick={() => setError("")} className="rounded-full bg-white/20 px-2 text-xs">✕</button>
        </div>
      )}
    </Ctx.Provider>
  );
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore must be used inside StoreProvider");
  return s;
}

export type { Candidate, Company, CourseId, Evaluation, GapItem, Hiring, InterviewSlot, Offer, Requirement, Seminar };
