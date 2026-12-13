import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { OWNER_COOKIE, ownerToken, passcodeSet } from "@/lib/ownerAuth";
import { startSession } from "@/server/auth";
import { demoMode } from "@/server/storage";

export async function POST(req: Request) {
  const { passcode } = (await req.json().catch(() => ({}))) as { passcode?: string };
  if (!passcodeSet() && !(await demoMode())) return NextResponse.json({ ok: false, error: "Set OWNER_PASSCODE in Hostinger first." }, { status: 503 });
  if (passcodeSet() && passcode !== process.env.OWNER_PASSCODE) {
    await new Promise((r) => setTimeout(r, 800)); // slow down guessing
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  (await cookies()).set(OWNER_COOKIE, await ownerToken(), { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 });
  await startSession({ role: "owner" });
  return NextResponse.json({ ok: true });
}
