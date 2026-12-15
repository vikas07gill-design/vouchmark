import { checkCoupon, Denied } from "@/lib/engine";
import { BROWSE_FEE, couponDiscount, couponLabel } from "@/lib/config";
import { ctxFor, currentSession, fail, json } from "@/server/api";
import { loadState } from "@/server/storage";

export const dynamic = "force-dynamic";

// A company checks a discount code before buying the browsing plan. Nothing is saved.
export async function POST(req: Request) {
  const s = await currentSession();
  if (s?.role !== "company" || !s.id) return fail("Log in as a company to use a code.", 403);
  const { code } = (await req.json().catch(() => ({}))) as { code?: unknown };
  const x = await ctxFor(s, "chk000");
  try {
    const c = checkCoupon(await loadState(), x, s.id, String(code ?? ""));
    const discount = couponDiscount(c);
    return json({ ok: true, code: c.code, label: couponLabel(c), discount, price: BROWSE_FEE, amount: BROWSE_FEE - discount });
  } catch (e) {
    if (e instanceof Denied) return json({ ok: false, error: e.message });
    throw e;
  }
}
