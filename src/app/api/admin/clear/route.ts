import { currentSession, fail, json, viewFor } from "@/server/api";
import { clearAllData } from "@/server/storage";

/** Owner only: wipe all sample (or test) data before launch. The owner must type CLEAR to confirm. */
export async function POST(req: Request) {
  const s = await currentSession();
  if (s?.role !== "owner") return fail("Owner only.", 403);
  const { confirm } = (await req.json().catch(() => ({}))) as { confirm?: string };
  if (confirm !== "CLEAR") return fail("Type CLEAR to confirm.");
  await clearAllData();
  return json({ ok: true, view: await viewFor(s) });
}
