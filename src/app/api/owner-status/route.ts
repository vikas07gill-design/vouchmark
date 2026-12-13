import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { OWNER_COOKIE, ownerToken, passcodeSet } from "@/lib/ownerAuth";

export const dynamic = "force-dynamic";

export async function GET() {
  const c = (await cookies()).get(OWNER_COOKIE)?.value;
  return NextResponse.json({ authed: !!c && c === (await ownerToken()), passcodeSet: passcodeSet() }, { headers: { "Cache-Control": "no-store" } });
}
