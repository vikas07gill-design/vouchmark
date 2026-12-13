import { currentSession, fail, json, viewFor } from "@/server/api";
import { demoMode, resetToSample } from "@/server/storage";

export async function POST() {
  const s = await currentSession();
  if (s?.role !== "owner") return fail("Owner only.", 403);
  if (!(await demoMode())) return fail("Reset is only allowed in demo mode.", 409);
  await resetToSample();
  return json({ ok: true, view: await viewFor(s) });
}
