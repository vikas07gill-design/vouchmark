import { fail, json } from "@/server/api";
import { sendLoginCode } from "@/server/flows";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { phone?: string; email?: string };
  const r = await sendLoginCode(body);
  return r.ok ? json({ ok: true, ...r.data }) : fail(r.error, r.status);
}
