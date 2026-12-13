import { json, viewFor } from "@/server/api";
import { endSession } from "@/server/auth";

export async function POST() {
  await endSession();
  return json({ ok: true, view: await viewFor(undefined) });
}
