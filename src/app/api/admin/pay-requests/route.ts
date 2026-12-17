import { currentSession, fail, json, viewFor } from "@/server/api";
import { approveRequest, rejectRequest } from "@/server/payments";

export const dynamic = "force-dynamic";

/** Owner: approve a UPI payment by hand (money seen in the bank app), or reject it. */
export async function POST(req: Request) {
  const s = await currentSession();
  if (s?.role !== "owner") return fail("Owner only.", 403);
  const { id, approve, note } = (await req.json().catch(() => ({}))) as { id?: string; approve?: boolean; note?: string };
  if (typeof id !== "string") return fail("Bad request.");
  if (approve) {
    const r = await approveRequest(id, "owner");
    if (!r.ok) return json({ ok: false, error: r.error, view: await viewFor(s) }, 409);
  } else await rejectRequest(id, typeof note === "string" ? note : "");
  return json({ ok: true, view: await viewFor(s) });
}
