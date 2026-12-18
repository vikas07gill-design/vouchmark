import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { OWNER_COOKIE, ownerToken, passcodeSet } from "@/lib/ownerAuth";
import { startSession } from "@/server/auth";
import { demoMode, getRecord, setRecord } from "@/server/storage";

/** Wrong passcodes allowed per address in an hour, before it is locked for the rest of that hour. */
const TRIES = 5;
const HOUR = 3600000;
// The last address in x-forwarded-for is the one our host's proxy saw (earlier ones can be typed in by anyone).
const who = (req: Request) => (req.headers.get("x-forwarded-for")?.split(",").pop() || req.headers.get("x-real-ip") || "local").trim().slice(0, 64);

export async function POST(req: Request) {
  const { passcode } = (await req.json().catch(() => ({}))) as { passcode?: string };
  if (!passcodeSet() && !(await demoMode())) return NextResponse.json({ ok: false, error: "Set OWNER_PASSCODE in Hostinger first." }, { status: 503 });
  const ip = who(req);
  const fails = ((await getRecord<number[]>("owner_fail", ip)) ?? []).filter((t) => t > Date.now() - HOUR);
  if (fails.length >= TRIES) return NextResponse.json({ ok: false, error: "Too many wrong passcodes. Try again in an hour." }, { status: 429 });
  if (passcodeSet() && passcode !== process.env.OWNER_PASSCODE) {
    await setRecord("owner_fail", ip, [...fails, Date.now()]);
    await new Promise((r) => setTimeout(r, 800)); // slow down guessing
    return NextResponse.json({ ok: false, error: fails.length + 1 >= TRIES ? "Too many wrong passcodes. Try again in an hour." : undefined }, { status: 401 });
  }
  (await cookies()).set(OWNER_COOKIE, await ownerToken(), { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 });
  await startSession({ role: "owner" });
  return NextResponse.json({ ok: true });
}
