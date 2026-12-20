import { startAppSession } from "@/server/auth";
import { viewFor } from "@/server/api";
import { checkLoginCode } from "@/server/flows";
import { err, ok, readBody } from "@/server/v1";

/**
 * Step 2 of login: { email | phone, code, side: "job" | "hire", device? } -> { token, expiresAt, isNew, role, id, view }.
 * isNew = no account yet: sign up with POST /api/v1/actions/createCandidate (or createCompany) using the same token.
 */
export async function POST(req: Request) {
  const body = await readBody(req);
  const r = await checkLoginCode(body);
  if (!r.ok) return err(r.error, r.status);
  const t = await startAppSession(r.data.session, typeof body.device === "string" ? body.device : undefined);
  const s = r.data.session;
  return ok({ ...t, isNew: r.data.isNew, role: s.role, id: s.id ?? null, view: await viewFor({ ...s, exp: 0 }) });
}
