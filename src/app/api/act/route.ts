import { fail, json } from "@/server/api";
import { runAction } from "@/server/flows";

export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { name?: string; args?: unknown[]; nonce?: string };
  const r = await runAction(body.name, body.args, body.nonce ?? "");
  if (r.ok) return json({ ok: true, ...r.data });
  if (r.view) return json({ ok: false, error: r.error, view: r.view }, r.status);
  // The website shows these as plain "bad request" errors.
  return fail(r.error, r.status === 500 ? 500 : 400);
}
