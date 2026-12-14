import { currentSession, fail, json, viewFor } from "@/server/api";
import { setRecord } from "@/server/storage";
import { passcodeSet } from "@/lib/ownerAuth";

export async function POST(req: Request) {
  const s = await currentSession();
  if (s?.role !== "owner") return fail("Owner only.", 403);
  const { demoMode, joiningFee } = (await req.json().catch(() => ({}))) as { demoMode?: boolean; joiningFee?: { mode?: string; pct?: number; fixed?: number } };
  if (joiningFee) {
    const mode = joiningFee.mode === "fixed" ? "fixed" : "pct";
    const pct = Number(joiningFee.pct), fixed = Number(joiningFee.fixed);
    if (!(pct >= 0 && pct <= 50) || !(fixed >= 0 && fixed <= 10000000)) return fail("Enter a percentage between 0 and 50 and a sensible fixed amount.");
    await setRecord("setting", "joining_fee", { mode, pct, fixed });
    return json({ ok: true, view: await viewFor(s) });
  }
  if (typeof demoMode !== "boolean") return fail("Bad request.");
  if (!demoMode && !passcodeSet()) return fail("Set OWNER_PASSCODE in Hostinger first, so only you can open the owner dashboard.", 409);
  await setRecord("setting", "demo_mode", demoMode);
  return json({ ok: true, view: await viewFor(s) });
}
