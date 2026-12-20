import { endSession } from "@/server/auth";
import { ok } from "@/server/v1";

/** Log out: the token stops working. */
export async function POST() {
  await endSession();
  return ok();
}
