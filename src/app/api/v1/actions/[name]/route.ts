import { newNonce, runAction } from "@/server/flows";
import { err, ok, readBody } from "@/server/v1";

export const dynamic = "force-dynamic";

/**
 * Do something: POST /api/v1/actions/applyToJob with { args: [...], nonce? }.
 * Same actions, arguments and checks as the website (see GET /api/v1 for the list).
 * Paid actions (unlock, buyPlan, enroll ...) go through /api/v1/pay/start first while UPI payments are on.
 */
export async function POST(req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const body = await readBody(req);
  const nonce = typeof body.nonce === "string" ? body.nonce : newNonce();
  const r = await runAction(name, body.args, nonce);
  if (r.ok) return ok(r.data);
  return err(r.error, r.status, r.view ? { view: r.view } : {});
}
