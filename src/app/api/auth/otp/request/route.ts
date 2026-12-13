import { digitsOnly, fail, json } from "@/server/api";
import { issueOtp, sendSms, smsReady } from "@/server/auth";
import { demoMode } from "@/server/storage";

export async function POST(req: Request) {
  const { phone } = (await req.json().catch(() => ({}))) as { phone?: string };
  const p = digitsOnly(phone);
  if (!/^[6-9]\d{9}$/.test(p)) return fail("Enter a valid 10-digit mobile number.");
  const demo = await demoMode();
  if (!smsReady() && !demo) return fail("Login by SMS isn't set up yet.", 503);
  const r = await issueOtp(p);
  if (!r.ok) return fail(r.reason, 429);
  if (smsReady()) {
    if (!(await sendSms(p, r.code))) return fail("Couldn't send the SMS. Try again.", 502);
    return json({ ok: true, sent: true });
  }
  // No SMS provider yet: in demo mode the code is shown on screen.
  return json({ ok: true, sent: false, demoCode: r.code });
}
