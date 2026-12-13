import { currentSession, fail, json, viewFor } from "@/server/api";
import { startSession } from "@/server/auth";
import { demoMode, loadState } from "@/server/storage";
import { demoAccountsOf } from "@/lib/view";

// One-tap logins for the sample accounts. Only while demo mode is on.
export async function POST(req: Request) {
  if (!(await demoMode())) return fail("Demo logins are switched off.", 403);
  const { role, id } = (await req.json().catch(() => ({}))) as { role?: string; id?: string };
  const db = await loadState();
  const ok = demoAccountsOf(db).some((a) => a.role === role && a.id === id) || (role === "candidate" && db.candidates.some((c) => c.id === id));
  if (!ok) return fail("Unknown demo account.", 404);
  await startSession({ role: role as "candidate" | "company", id });
  return json({ ok: true, view: await viewFor(await currentSession()) });
}
