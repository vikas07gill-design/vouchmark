import { currentSession, fail, json, viewFor } from "@/server/api";
import { Denied } from "@/lib/engine";
import { approveRequest, ownerSetRef, rejectRequest } from "@/server/payments";

export const dynamic = "force-dynamic";

/** Owner: approve a UPI payment by hand (money seen in the bank app), or reject it. */
export async function POST(req: Request) {
  const s = await currentSession();
  if (s?.role !== "owner") return fail("Owner only.", 403);
  const { id, invoiceId, utr, approve, note } = (await req.json().catch(() => ({}))) as { id?: string; invoiceId?: string; utr?: string; approve?: boolean; note?: string };
  // Owner notes the bank reference; the next statement upload matches it (and opens the payment) automatically.
  if (utr !== undefined) {
    try {
      const r = await ownerSetRef({ id: typeof id === "string" ? id : undefined, invoiceId: typeof invoiceId === "string" ? invoiceId : undefined }, utr);
      if (approve) {
        const a = await approveRequest(r.id, "owner");
        if (!a.ok) return json({ ok: false, error: a.error, view: await viewFor(s) }, 409);
      }
      return json({ ok: true, view: await viewFor(s) });
    } catch (e) {
      if (e instanceof Denied) return fail(e.message, 409);
      throw e;
    }
  }
  if (typeof id !== "string") return fail("Bad request.");
  if (approve) {
    const r = await approveRequest(id, "owner");
    if (!r.ok) return json({ ok: false, error: r.error, view: await viewFor(s) }, 409);
  } else await rejectRequest(id, typeof note === "string" ? note : "");
  return json({ ok: true, view: await viewFor(s) });
}
