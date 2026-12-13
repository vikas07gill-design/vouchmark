import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { OWNER_COOKIE, ownerToken, passcodeSet } from "@/lib/ownerAuth";
import { currentSession } from "@/server/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const c = (await cookies()).get(OWNER_COOKIE)?.value;
  const s = await currentSession();
  const authed = !!c && c === (await ownerToken()) && s?.role === "owner";
  return NextResponse.json({ authed, passcodeSet: passcodeSet() }, { headers: { "Cache-Control": "no-store" } });
}
