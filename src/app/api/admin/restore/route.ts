import { currentSession, fail, json } from "@/server/api";
import { restoreBackup } from "@/server/backup";

export const dynamic = "force-dynamic";

/** Owner only: put a downloaded backup back. The owner must type RESTORE to confirm. */
export async function POST(req: Request) {
  const s = await currentSession();
  if (s?.role !== "owner") return fail("Owner only.", 403);
  if (req.headers.get("x-confirm") !== "RESTORE") return fail("Type RESTORE to confirm.");
  if (!req.body) return fail("Choose a backup file.");
  try {
    return json({ ok: true, ...(await restoreBackup(req.body)) });
  } catch (e) {
    return fail((e as Error).message || "Restore failed.", 400);
  }
}
