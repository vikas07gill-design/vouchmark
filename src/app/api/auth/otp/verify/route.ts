import { fail, json, viewFor, currentSession } from "@/server/api";
import { startSession } from "@/server/auth";
import { checkLoginCode } from "@/server/flows";

export async function POST(req: Request) {
  const r = await checkLoginCode((await req.json().catch(() => ({}))) as Record<string, unknown>);
  if (!r.ok) return fail(r.error, r.status);
  await startSession(r.data.session);
  return json({ ok: true, isNew: r.data.isNew, view: await viewFor(await currentSession()) });
}
