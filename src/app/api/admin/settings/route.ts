import { currentSession, fail, json, viewFor } from "@/server/api";
import { setRecord } from "@/server/storage";
import { passcodeSet } from "@/lib/ownerAuth";

export async function POST(req: Request) {
  const s = await currentSession();
  if (s?.role !== "owner") return fail("Owner only.", 403);
  const { demoMode } = (await req.json().catch(() => ({}))) as { demoMode?: boolean };
  if (typeof demoMode !== "boolean") return fail("Bad request.");
  if (!demoMode && !passcodeSet()) return fail("Set OWNER_PASSCODE in Hostinger first, so only you can open the owner dashboard.", 409);
  await setRecord("setting", "demo_mode", demoMode);
  return json({ ok: true, view: await viewFor(s) });
}
