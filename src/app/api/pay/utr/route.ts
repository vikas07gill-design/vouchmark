import { Denied } from "@/lib/engine";
import { currentSession, fail, json, viewFor } from "@/server/api";
import { submitUtr } from "@/server/payments";

export const dynamic = "force-dynamic";

/** The customer has paid by UPI and types the reference number (UTR). */
export async function POST(req: Request) {
  const { id, utr } = (await req.json().catch(() => ({}))) as { id?: string; utr?: string };
  const s = await currentSession();
  if (!s?.id) return fail("Please log in first.", 401);
  if (typeof id !== "string") return fail("Bad request.");
  try {
    const request = await submitUtr(s, id, utr);
    return json({ ok: true, request, view: await viewFor(s) });
  } catch (e) {
    if (e instanceof Denied) return fail(e.message, 403);
    console.error("utr failed", e);
    return fail("Something went wrong. Please try again.", 500);
  }
}
