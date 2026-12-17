import { Denied } from "@/lib/engine";
import { currentSession, fail, json } from "@/server/api";
import { PAYABLE, startUpiPayment, upiOn, upiSetting, type PayableName } from "@/server/payments";

export const dynamic = "force-dynamic";

/** Start paying for something. Answers direct (UPI is off: use /api/act), free (nothing to pay) or a UPI request to pay. */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { name?: string; args?: unknown[] };
  const name = body.name as PayableName;
  if (!PAYABLE.includes(name) || !Array.isArray(body.args) || JSON.stringify(body.args).length > 2000) return fail("Bad request.");
  if (!(await upiOn())) return json({ ok: true, direct: true });
  const s = await currentSession();
  if (!s?.id) return fail("Please log in first.", 401);
  try {
    const r = await startUpiPayment(s, name, body.args);
    if (r.free) return json({ ok: true, free: true });
    const u = await upiSetting();
    return json({ ok: true, request: r.request, upi: { upiId: u.upiId, payee: u.payee } });
  } catch (e) {
    if (e instanceof Denied) return fail(e.message, 403);
    console.error("pay start failed", e);
    return fail("Something went wrong. Please try again.", 500);
  }
}
