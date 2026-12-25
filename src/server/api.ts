import { NextResponse } from "next/server";
import type { CourseId, CourseMedia, DbState } from "@/lib/types";
import { COURSES, courseById } from "@/lib/config";
import { makeCtx } from "@/lib/engine";
import { demoAccountsOf, marketOf, scopeFor, type View } from "@/lib/view";
import { todayISO } from "@/lib/format";
import { currentSession, emailReady, smsReady, type SessionRec } from "./auth";
import { emailLog } from "./reminders";
import { alertEmails } from "./eventMail";
import { allRequests, upiSetting } from "./payments";
import { courseMedia, demoMode, joiningFeeRule, loadState, moneyOffers, offerClicks, planCoupons, storageName, taxSetting } from "./storage";

export async function viewFor(s: SessionRec | undefined, d?: DbState): Promise<View> {
  const db = d ?? (await loadState());
  const demo = await demoMode();
  const media = await courseMedia();
  const today = todayISO();
  return {
    ...scopeFor(db, s ?? {}, todayISO()),
    demoMode: demo,
    demoAccounts: demo ? demoAccountsOf(db) : [],
    market: marketOf(db),
    slotsBooked: db.candidates.filter((c) => c.slot && c.status === "Pending Review").map((c) => ({ date: c.slot!.date, time: c.slot!.time })),
    pendingPhone: s && !s.id ? s.phone : undefined,
    pendingEmail: s && !s.id ? s.email : undefined,
    storage: await storageName(),
    emailReady: s?.role === "owner" ? emailReady() : undefined,
    smsLogin: smsReady() || demo, // mobile-number login is offered only once an SMS provider is set up
    joiningFee: await joiningFeeRule(),
    // Partner links stay on the server for everyone but the owner; job seekers click through /api/offer/<id>.
    moneyOffers: (await moneyOffers()).map((o) => (s?.role === "owner" ? o : { ...o, link: "" })),
    offerClicks: s?.role === "owner" ? await offerClicks() : undefined,
    emailLog: s?.role === "owner" ? await emailLog() : undefined,
    alertEmails: s?.role === "owner" ? await alertEmails() : undefined,
    planCoupons: s?.role === "owner" ? await planCoupons() : undefined,
    ...(await taxView(s)),
    courseMedia: mediaFor(media, db, s),
    coursesReady: COURSES.filter((c) => media[c.id]?.some(Boolean) || db.seminars.some((m) => m.courseId === c.id && m.date >= today)).map((c) => c.id),
    ...(await upiView(s)),
  };
}

/** Free courses' videos are public. A paid course's videos go only to the owner and job seekers enrolled in it. */
function mediaFor(all: CourseMedia, db: DbState, s: SessionRec | undefined): CourseMedia {
  if (s?.role === "owner") return all;
  const mine = new Set(s?.role === "candidate" ? db.enrollments.filter((e) => e.candidateId === s.id).map((e) => e.courseId) : []);
  return Object.fromEntries(Object.entries(all).filter(([id]) => (courseById(id)?.price ?? 0) === 0 || mine.has(id as CourseId))) as CourseMedia;
}

async function taxView(s: SessionRec | undefined) {
  const t = await taxSetting();
  return {
    gst: t.on && t.gstin ? { rate: t.rate, company: t.company, candidate: t.candidate } : undefined,
    taxSetting: s?.role === "owner" ? t : undefined,
  };
}

async function upiView(s: SessionRec | undefined) {
  const u = await upiSetting();
  const on = u.on && !!u.upiId;
  const owner = s?.role === "owner";
  const mine = owner || s?.id ? (await allRequests()).filter((r) => owner || (r.accountId === s!.id && r.role === s!.role)) : [];
  return {
    upiPay: on ? { upiId: u.upiId, payee: u.payee } : undefined,
    upiSetting: owner ? u : undefined,
    payRequests: owner ? mine.slice(0, 300) : mine.filter((r) => r.status !== "approved" || Date.now() - Date.parse(r.decidedAt ?? r.createdAt) < 7 * 86400000).slice(0, 30),
  };
}

export async function ctxFor(s: SessionRec | undefined, nonce: string) {
  return makeCtx({ role: s?.id || s?.role === "owner" ? s.role : undefined, id: s?.id, phone: s?.phone, email: s?.email, demo: await demoMode(), joiningFee: await joiningFeeRule(), coupons: await planCoupons(), tax: await taxSetting() }, nonce);
}

export const json = (v: unknown, status = 200) => NextResponse.json(v, { status, headers: { "cache-control": "no-store" } });
export const fail = (msg: string, status = 400) => json({ ok: false, error: msg }, status);
export { currentSession };
export const digitsOnly = (s: unknown) => (typeof s === "string" ? s.replace(/\D/g, "").slice(-10) : "");
