import { currentSession, fail, json } from "@/server/api";
import { backupStatus } from "@/server/backup";

export const dynamic = "force-dynamic";

/** Owner only: how much is stored and when the last backup was downloaded. */
export async function GET() {
  const s = await currentSession();
  if (s?.role !== "owner") return fail("Owner only.", 403);
  return json({ ok: true, status: await backupStatus() });
}
