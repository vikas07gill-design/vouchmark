import { NextResponse } from "next/server";
import { currentSession } from "@/server/api";
import { getRecord, moneyOffers, setRecord } from "@/server/storage";

// A job seeker's click on a live money offer: count it (no personal data kept) and send them to the partner.
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // Relative redirect, so it works behind Hostinger's proxy.
  const back = new Response(null, { status: 302, headers: { location: "/candidate/offers", "cache-control": "no-store" } });
  const s = await currentSession();
  if (s?.role !== "candidate" || !s.id) return back;
  const offer = (await moneyOffers()).find((o) => o.id === id);
  if (!offer?.live || !/^https:\/\//i.test(offer.link)) return back;
  const clicks = (await getRecord<Record<string, number>>("setting", "offer_clicks")) ?? {};
  await setRecord("setting", "offer_clicks", { ...clicks, [offer.id]: (clicks[offer.id] ?? 0) + 1 });
  return NextResponse.redirect(offer.link);
}
