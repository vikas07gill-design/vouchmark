import { NextResponse } from "next/server";
import { loadState, storageName } from "@/server/storage";

export const dynamic = "force-dynamic";
// Quick check that the database is reachable. Shows no data and no settings.
export async function GET() {
  try {
    await loadState();
    return NextResponse.json({ ok: true, storage: await storageName() }, { headers: { "cache-control": "no-store" } });
  } catch (e) {
    const code = (e as { code?: string }).code ?? "ERROR";
    return NextResponse.json({ ok: false, error: code }, { status: 503, headers: { "cache-control": "no-store" } });
  }
}
