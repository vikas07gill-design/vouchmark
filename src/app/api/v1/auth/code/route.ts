import { sendLoginCode } from "@/server/flows";
import { err, ok, readBody } from "@/server/v1";

/** Step 1 of login: send a 6-digit code to { email } (default) or { phone } (once SMS is set up). */
export async function POST(req: Request) {
  const r = await sendLoginCode(await readBody(req));
  return r.ok ? ok(r.data) : err(r.error, r.status);
}
