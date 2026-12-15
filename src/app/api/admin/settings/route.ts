import { currentSession, fail, json, viewFor } from "@/server/api";
import { moneyOffers as savedOffers, setRecord } from "@/server/storage";
import { MONEY_OFFER_IDS, type MoneyOffer } from "@/lib/config";
import { todayISO } from "@/lib/format";
import { passcodeSet } from "@/lib/ownerAuth";
import { emailReady, smsReady } from "@/server/auth";

export async function POST(req: Request) {
  const s = await currentSession();
  if (s?.role !== "owner") return fail("Owner only.", 403);
  const { demoMode, joiningFee, moneyOffers } = (await req.json().catch(() => ({}))) as { demoMode?: boolean; joiningFee?: { mode?: string; pct?: number; fixed?: number }; moneyOffers?: Partial<MoneyOffer>[] };
  if (Array.isArray(moneyOffers)) {
    const old = await savedOffers();
    const txt = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
    const next: MoneyOffer[] = [];
    for (const o of old) {
      const p = moneyOffers.find((x) => x?.id === o.id);
      if (!p) { next.push(o); continue; }
      const link = txt(p.link, 1000), partner = txt(p.partner, 80);
      if (link && !/^https:\/\/[^\s]+$/i.test(link)) return fail(`${o.title}: the partner link must start with https://`);
      const live = p.live === true;
      if (live && (!link || !partner)) return fail(`${o.title}: add the partner name and link before turning it live.`);
      next.push({ id: o.id, title: txt(p.title, 80) || o.title, partner, blurb: txt(p.blurb, 300) || o.blurb, link, live, liveAt: live ? (o.live ? o.liveAt : todayISO()) : undefined });
    }
    if (next.some((o) => !MONEY_OFFER_IDS.includes(o.id))) return fail("Bad request.");
    await setRecord("setting", "money_offers", next);
    return json({ ok: true, view: await viewFor(s) });
  }
  if (joiningFee) {
    const mode = joiningFee.mode === "fixed" ? "fixed" : "pct";
    const pct = Number(joiningFee.pct), fixed = Number(joiningFee.fixed);
    if (!(pct >= 0 && pct <= 50) || !(fixed >= 0 && fixed <= 10000000)) return fail("Enter a percentage between 0 and 50 and a sensible fixed amount.");
    await setRecord("setting", "joining_fee", { mode, pct, fixed });
    return json({ ok: true, view: await viewFor(s) });
  }
  if (typeof demoMode !== "boolean") return fail("Bad request.");
  if (!demoMode && !passcodeSet()) return fail("Set OWNER_PASSCODE in Hostinger first, so only you can open the owner dashboard.", 409);
  if (!demoMode && !emailReady() && !smsReady()) return fail("Set up email first (SMTP_USER and SMTP_PASS in Hostinger), otherwise nobody can receive a login code.", 409);
  await setRecord("setting", "demo_mode", demoMode);
  return json({ ok: true, view: await viewFor(s) });
}
