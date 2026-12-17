import { Denied } from "@/lib/engine";
import { currentSession, fail, json } from "@/server/api";
import { PAYABLE, quotePurchase, type PayableName } from "@/server/payments";

export const dynamic = "force-dynamic";

/** Checkout: the price of a purchase (list price, code discount, GST, total) before paying. Nothing is saved. */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { name?: string; args?: unknown[] };
  const name = body.name as PayableName;
  if (!PAYABLE.includes(name) || !Array.isArray(body.args) || JSON.stringify(body.args).length > 2000) return fail("Bad request.");
  const s = await currentSession();
  if (!s?.id) return fail("Please log in first.", 401);
  try {
    return json({ ok: true, quote: await quotePurchase(s, name, body.args) });
  } catch (e) {
    if (e instanceof Denied) return json({ ok: false, error: e.message });
    console.error("quote failed", e);
    return fail("Something went wrong. Please try again.", 500);
  }
}
