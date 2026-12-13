import { digitsOnly, fail, json } from "@/server/api";
import { emailReady, issueOtp, sendEmail, sendSms, smsReady } from "@/server/auth";
import { demoMode } from "@/server/storage";
import { BRAND } from "@/lib/config";

const normEmail = (e: unknown) => (typeof e === "string" ? e.trim().toLowerCase().slice(0, 120) : "");

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { phone?: string; email?: string };
  const demo = await demoMode();
  if (body.email !== undefined) {
    const e = normEmail(body.email);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)) return fail("Enter a valid email address.");
    if (!emailReady() && !demo) return fail("Login by email isn't set up yet.", 503);
    const r = await issueOtp(`email:${e}`);
    if (!r.ok) return fail(r.reason, 429);
    if (emailReady()) {
      if (!(await sendEmail(e, r.code, BRAND))) return fail("Couldn't send the email. Try again.", 502);
      return json({ ok: true, sent: true });
    }
    return json({ ok: true, sent: false, demoCode: r.code });
  }
  const p = digitsOnly(body.phone);
  if (!/^[6-9]\d{9}$/.test(p)) return fail("Enter a valid 10-digit mobile number.");
  if (!smsReady() && !demo) return fail("Login by SMS isn't set up yet. Use your email instead.", 503);
  const r = await issueOtp(p);
  if (!r.ok) return fail(r.reason, 429);
  if (smsReady()) {
    if (!(await sendSms(p, r.code))) return fail("Couldn't send the SMS. Try again.", 502);
    return json({ ok: true, sent: true });
  }
  // No SMS provider yet: in demo mode the code is shown on screen.
  return json({ ok: true, sent: false, demoCode: r.code });
}
