import { currentSession, fail } from "@/server/api";
import { backupStream } from "@/server/backup";

export const dynamic = "force-dynamic";

/** Owner only: download a full backup (all records and uploaded documents). */
export async function GET() {
  const s = await currentSession();
  if (s?.role !== "owner") return fail("Owner only.", 403);
  const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");
  return new Response(backupStream(), {
    headers: {
      "content-type": "application/x-ndjson",
      "content-disposition": `attachment; filename="careerchinta-backup-${stamp}.ccbackup"`,
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
}
