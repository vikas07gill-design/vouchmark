import { loginCodeEmail, reminderEmail } from "./emailTemplate";
import { LEGAL } from "@/lib/config";
// Sessions: a random token in an httpOnly cookie; only its hash is stored.
import { cookies, headers } from "next/headers";
import { createHash, randomBytes, randomInt } from "crypto";
import type { Role } from "@/lib/types";
import { OWNER_COOKIE, ownerToken } from "@/lib/ownerAuth";
import { delRecord, getRecord, setRecord } from "./storage";

export const SESSION_COOKIE = "gf_session";
const DAYS = 30;

export type SessionRec = { role?: Role; id?: string; phone?: string; email?: string; exp: number; /** Made by the phone app (bearer token), not a browser. */ app?: { device?: string } };
const hash = (s: string) => createHash("sha256").update(s).digest("hex");

/** Phone apps send "Authorization: Bearer <token>" instead of the cookie. */
export async function bearerToken(): Promise<string | undefined> {
  const h = (await headers()).get("authorization") ?? "";
  const m = /^Bearer\s+([a-f0-9]{64})$/i.exec(h.trim());
  return m?.[1].toLowerCase();
}

export async function currentSession(): Promise<SessionRec | undefined> {
  const bt = await bearerToken();
  if (bt) {
    const rec = await getRecord<SessionRec>("session", hash(bt));
    // The owner never logs in from the app: owner powers stay with the browser + owner lock cookie.
    if (!rec || rec.exp < Date.now() || rec.role === "owner" || !rec.app) return undefined;
    return rec;
  }
  const jar = await cookies();
  const t = jar.get(SESSION_COOKIE)?.value;
  if (!t) return undefined;
  const rec = await getRecord<SessionRec>("session", hash(t));
  if (!rec || rec.exp < Date.now()) return undefined;
  // The owner session also needs the owner lock cookie (changes when the passcode changes).
  if (rec.role === "owner" && jar.get(OWNER_COOKIE)?.value !== (await ownerToken())) return undefined;
  return rec;
}

export async function startSession(s: Omit<SessionRec, "exp">) {
  const jar = await cookies();
  const old = jar.get(SESSION_COOKIE)?.value;
  if (old) await delRecord("session", hash(old));
  const t = randomBytes(32).toString("hex");
  await setRecord("session", hash(t), { ...s, exp: Date.now() + DAYS * 86400000 });
  jar.set(SESSION_COOKIE, t, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: DAYS * 86400 });
}

/** Phone app login: returns the token the app keeps (no cookie). Only its hash is stored. */
export async function startAppSession(s: Omit<SessionRec, "exp" | "app">, device?: string) {
  const t = randomBytes(32).toString("hex");
  const exp = Date.now() + DAYS * 86400000;
  await setRecord("session", hash(t), { ...s, exp, app: { device: device?.slice(0, 60) } });
  return { token: t, expiresAt: new Date(exp).toISOString() };
}

export async function updateSession(s: Omit<SessionRec, "exp">) {
  const bt = await bearerToken();
  if (bt) {
    const rec = await getRecord<SessionRec>("session", hash(bt));
    if (rec && rec.role !== "owner" && s.role !== "owner") await setRecord("session", hash(bt), { ...rec, ...s, exp: Date.now() + DAYS * 86400000 });
    return;
  }
  const t = (await cookies()).get(SESSION_COOKIE)?.value;
  if (t) await setRecord("session", hash(t), { ...s, exp: Date.now() + DAYS * 86400000 });
  else await startSession(s);
}

export async function endSession() {
  const bt = await bearerToken();
  if (bt) return void (await delRecord("session", hash(bt)));
  const jar = await cookies();
  const t = jar.get(SESSION_COOKIE)?.value;
  if (t) await delRecord("session", hash(t));
  jar.delete(SESSION_COOKIE);
}

// ---------- one-time codes ----------
type OtpRec = { hash: string; exp: number; tries: number; sent: number[] };

export async function issueOtp(phone: string): Promise<{ ok: true; code: string } | { ok: false; reason: string }> {
  const rec = await getRecord<OtpRec>("otp", phone);
  const recent = (rec?.sent ?? []).filter((t) => t > Date.now() - 3600000);
  if (recent.length >= 5) return { ok: false, reason: "Too many codes requested. Try again in an hour." };
  if (recent.some((t) => t > Date.now() - 30000)) return { ok: false, reason: "Wait 30 seconds before asking for a new code." };
  const code = String(randomInt(100000, 1000000));
  await setRecord("otp", phone, { hash: hash(`${phone}:${code}`), exp: Date.now() + 10 * 60000, tries: 0, sent: [...recent, Date.now()] });
  return { ok: true, code };
}

export async function checkOtp(phone: string, code: string): Promise<boolean> {
  const rec = await getRecord<OtpRec>("otp", phone);
  if (!rec || rec.exp < Date.now() || rec.tries >= 5) return false;
  if (rec.hash !== hash(`${phone}:${code}`)) {
    await setRecord("otp", phone, { ...rec, tries: rec.tries + 1 });
    return false;
  }
  await setRecord("otp", phone, { ...rec, exp: 0 });
  return true;
}

/** Sends the code by SMS through MSG91 once MSG91_AUTHKEY and MSG91_TEMPLATE_ID are set in Hostinger. */
export async function sendSms(phone: string, code: string): Promise<boolean> {
  const key = process.env.MSG91_AUTHKEY;
  const template = process.env.MSG91_TEMPLATE_ID;
  if (!key || !template) return false;
  const r = await fetch("https://control.msg91.com/api/v5/flow", {
    method: "POST",
    headers: { authkey: key, "content-type": "application/json" },
    body: JSON.stringify({ template_id: template, short_url: "0", recipients: [{ mobiles: `91${phone}`, otp: code }] }),
  }).catch(() => undefined);
  return !!r?.ok;
}
const replyTo = () => process.env.SMTP_REPLY_TO || LEGAL.email;

/** Sends the code by email from your own mailbox (Hostinger email) once SMTP_USER and SMTP_PASS are set. */
export async function sendEmail(to: string, code: string, brand: string): Promise<boolean> {
  const user = process.env.SMTP_USER, pass = process.env.SMTP_PASS;
  if (!user || !pass) return false;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const nodemailer = require("nodemailer") as typeof import("nodemailer");
  const port = Number(process.env.SMTP_PORT || 465);
  const t = nodemailer.createTransport({ host: process.env.SMTP_HOST || "smtp.hostinger.com", port, secure: port === 465, auth: { user, pass } });
  try {
    await t.sendMail({
      from: `${brand} <${process.env.SMTP_FROM || user}>`,
      to,
      subject: `${code} is your ${brand} login code`,
      text: `Your ${brand} login code is ${code}.\n\nIt works for 10 minutes. If you didn't ask for it, ignore this email.`,
      html: loginCodeEmail(code),
      replyTo: replyTo(),
    });
    return true;
  } catch (e) {
    console.error("email send failed", (e as Error).message);
    return false;
  }
}
/** Any plain email (reminders). Returns false when SMTP is not set up yet. */
/** Sample accounts use made-up addresses (example.in etc.): never email them. */
export const isSampleAddress = (to: string) => /[@.]example\.in$/i.test(to.trim());

export async function sendMail(to: string, subject: string, text: string, brand: string): Promise<boolean> {
  const user = process.env.SMTP_USER, pass = process.env.SMTP_PASS;
  if (!user || !pass || !to || isSampleAddress(to)) return false;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const nodemailer = require("nodemailer") as typeof import("nodemailer");
  const port = Number(process.env.SMTP_PORT || 465);
  const t = nodemailer.createTransport({ host: process.env.SMTP_HOST || "smtp.hostinger.com", port, secure: port === 465, auth: { user, pass } });
  try {
    await t.sendMail({ from: `${brand} <${process.env.SMTP_FROM || user}>`, to, subject, text, html: reminderEmail(subject, text), replyTo: replyTo() });
    return true;
  } catch (e) {
    console.error("email send failed", (e as Error).message);
    return false;
  }
}
export const emailReady = () => !!(process.env.SMTP_USER && process.env.SMTP_PASS);
export const smsReady = () => !!(process.env.MSG91_AUTHKEY && process.env.MSG91_TEMPLATE_ID);
