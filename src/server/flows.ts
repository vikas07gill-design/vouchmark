// Login and actions shared by the website routes (/api/auth/*, /api/act) and the phone app API (/api/v1/*).
import { randomBytes } from "crypto";
import { ACTION_NAMES, applyAction, Denied, type ActionName, type Actions } from "@/lib/engine";
import type { DbState } from "@/lib/types";
import { BRAND } from "@/lib/config";
import { digits10 } from "@/lib/format";
import { ctxFor, currentSession, digitsOnly, viewFor } from "./api";
import { checkOtp, emailReady, issueOtp, sendEmail, sendSms, smsReady, updateSession, type SessionRec } from "./auth";
import { demoMode, loadState, mutate } from "./storage";
import { deliver, eventMails } from "./eventMail";
import { chargeOf, NOT_OPEN, PAYABLE, upiOn } from "./payments";

/** A result a route turns into JSON: ok with data, or an error with its HTTP status. */
export type Outcome<T> = { ok: true; data: T } | { ok: false; error: string; status: number; view?: unknown };
const no = (error: string, status = 400): Outcome<never> => ({ ok: false, error, status });

const normEmail = (e: unknown) => (typeof e === "string" ? e.trim().toLowerCase().slice(0, 120) : "");

/** Send a login code by email (default) or SMS. In demo mode without a mail/SMS provider the code comes back to show on screen. */
export async function sendLoginCode(body: { phone?: unknown; email?: unknown }): Promise<Outcome<{ sent: boolean; demoCode?: string }>> {
  const demo = await demoMode();
  if (body.email !== undefined) {
    const e = normEmail(body.email);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)) return no("Enter a valid email address.");
    if (!emailReady() && !demo) return no("Login by email isn't set up yet.", 503);
    const r = await issueOtp(`email:${e}`);
    if (!r.ok) return no(r.reason, 429);
    if (emailReady()) {
      if (!(await sendEmail(e, r.code, BRAND))) return no("Couldn't send the email. Try again.", 502);
      return { ok: true, data: { sent: true } };
    }
    return { ok: true, data: { sent: false, demoCode: r.code } };
  }
  const p = digitsOnly(body.phone);
  if (!/^[6-9]\d{9}$/.test(p)) return no("Enter a valid 10-digit mobile number.");
  if (!smsReady() && !demo) return no("Login by SMS isn't set up yet. Use your email instead.", 503);
  const r = await issueOtp(p);
  if (!r.ok) return no(r.reason, 429);
  if (smsReady()) {
    if (!(await sendSms(p, r.code))) return no("Couldn't send the SMS. Try again.", 502);
    return { ok: true, data: { sent: true } };
  }
  // No SMS provider yet: in demo mode the code is shown on screen.
  return { ok: true, data: { sent: false, demoCode: r.code } };
}

/** Check a login code. Returns who logged in; the caller starts a cookie (website) or token (app) session with it. */
export async function checkLoginCode(body: { phone?: unknown; email?: unknown; code?: unknown; side?: unknown }): Promise<Outcome<{ session: Omit<SessionRec, "exp">; isNew: boolean }>> {
  const e = normEmail(body.email);
  const p = e ? "" : digitsOnly(body.phone);
  if (!e && !p) return no("Enter your email or mobile number.");
  if (!(await checkOtp(e ? `email:${e}` : p, String(body.code ?? "").trim()))) {
    await new Promise((r) => setTimeout(r, 600));
    return no("That code is wrong or has expired.", 401);
  }
  const db = await loadState();
  const role = body.side === "hire" ? "company" : "candidate";
  const same = (x: string) => x.trim().toLowerCase() === e;
  const account = role === "company"
    ? db.companies.find((c) => (e ? same(c.email) : digits10(c.phone) === p))
    : db.candidates.find((c) => (e ? same(c.contact.email) : digits10(c.contact.phone) === p));
  // No account yet: remember the verified number/email so the sign-up form can use it.
  const verified = e ? { email: e } : { phone: p };
  return { ok: true, data: { session: account ? { role, id: account.id, ...verified } : { role, ...verified }, isNew: !account } };
}

export const newNonce = () => randomBytes(8).toString("hex").replace(/[^a-z0-9]/g, "").slice(0, 12).padEnd(6, "0");

/** Run one engine action for the logged-in person, with the same money and permission rules as the website. */
export async function runAction(nameIn: unknown, args: unknown, nonce: string): Promise<Outcome<{ value: unknown; view: Awaited<ReturnType<typeof viewFor>> }>> {
  const name = nameIn as ActionName;
  if (!ACTION_NAMES.includes(name) || !Array.isArray(args)) return no("Unknown action.", 404);
  if (!/^[a-z0-9]{6,16}$/.test(nonce)) return no("Bad request.");
  if (JSON.stringify(args).length > 200_000) return no("Too large.", 413);
  let s = await currentSession();
  const ctx = await ctxFor(s, nonce);
  // Anything that costs money never opens here: with UPI payments on it goes through /api/pay/start
  // and opens once the money is in; with UPI off it can't be bought at all (only free, e.g. a 100% code).
  const payable = s?.role !== "owner" && (PAYABLE as readonly string[]).includes(name);
  const upi = payable && (await upiOn());
  try {
    let prev: DbState | undefined;
    const res = await mutate((d) => {
      prev = d;
      const r = applyAction(d, ctx, name, args as Actions[typeof name]);
      if (payable && chargeOf(d, r.db) > 0) throw new Denied(upi ? "Please pay by UPI to continue. Refresh the page and try again." : NOT_OPEN);
      return r;
    });
    // Email the people involved (in the background, so the screen doesn't wait for the mail server).
    if (prev && res.db !== prev) {
      try { void deliver(eventMails(prev, res.db, name, args as unknown[], res.value)).catch((e) => console.error("event mail failed", e)); }
      catch (e) { console.error("event mail failed", e); }
    }
    // Signing up logs the new account in.
    if ((name === "createCandidate" || name === "createCompany") && typeof res.value === "string") {
      s = { ...s, role: name === "createCandidate" ? "candidate" : "company", id: res.value, exp: 0 };
      await updateSession({ role: s.role, id: s.id });
    }
    return { ok: true, data: { value: res.value, view: await viewFor(s, res.db) } };
  } catch (e) {
    if (e instanceof Denied) return { ok: false, error: e.message, status: 403, view: await viewFor(s) };
    console.error("act failed", name, e);
    return no("Something went wrong. Please try again.", 500);
  }
}
