import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { OWNER_COOKIE } from "@/lib/ownerAuth";
import { endSession } from "@/server/auth";

export async function POST() {
  (await cookies()).set(OWNER_COOKIE, "", { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 0 });
  await endSession();
  return NextResponse.json({ ok: true });
}
