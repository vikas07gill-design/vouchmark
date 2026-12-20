import { bearerToken, endSession, startAppSession } from "@/server/auth";
import { appSession, err, ok } from "@/server/v1";

/** Swap the current token for a new 30-day one (the old one stops working). Call it when the app opens. */
export async function POST() {
  // Only an app token can be swapped: a website cookie session is never touched here.
  const s = (await bearerToken()) ? await appSession() : undefined;
  if (!s?.app) return err("Please log in again.", 401);
  const { exp: _exp, app, ...rest } = s;
  void _exp;
  await endSession();
  return ok(await startAppSession(rest, app?.device));
}
