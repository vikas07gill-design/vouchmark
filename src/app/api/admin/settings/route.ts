import { currentSession, fail, json, viewFor } from "@/server/api";
import { JOINING_FEE_KEY, courseMedia, moneyOffers as savedOffers, setRecord } from "@/server/storage";
import { youtubeId } from "@/lib/engine";
import { BRAND, COUPON_FOR, COURSES, DEFAULT_TAX, GSTIN_RE, MONEY_OFFER_IDS, normCode, type CouponFor, type MoneyOffer, type PlanCoupon, type TaxSetting } from "@/lib/config";
import { todayISO } from "@/lib/format";
import { passcodeSet } from "@/lib/ownerAuth";
import { emailReady, sendMail, smsReady } from "@/server/auth";
import { ALERT_EMAILS_KEY } from "@/server/eventMail";
import type { UpiSetting } from "@/lib/types";

export async function POST(req: Request) {
  const s = await currentSession();
  if (s?.role !== "owner") return fail("Owner only.", 403);
  const { demoMode, joiningFee, moneyOffers, planCoupons, upiPay, courseVideos, tax, alertEmails } = (await req.json().catch(() => ({}))) as { alertEmails?: string; tax?: Partial<TaxSetting>; courseVideos?: { courseId?: string; links?: unknown[] }; upiPay?: Partial<UpiSetting>; demoMode?: boolean; joiningFee?: { mode?: string; pct?: number; fixed?: number }; moneyOffers?: Partial<MoneyOffer>[]; planCoupons?: Partial<PlanCoupon>[] };
  if (typeof alertEmails === "string") {
    const list = [...new Set(alertEmails.split(/[\s,;]+/).map((e) => e.trim().toLowerCase()).filter(Boolean))];
    if (!list.length) return fail("Enter at least one email address.");
    if (list.length > 3) return fail("You can add up to 3 email addresses.");
    const bad = list.find((e) => e.length > 120 || !/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/.test(e));
    if (bad) return fail(`${bad} is not a valid email address.`);
    await setRecord("setting", ALERT_EMAILS_KEY, list);
    // A test email right away, so a typing mistake or a spam folder shows up now and not when an alert is missed.
    const sent = await Promise.all(list.map((e) => sendMail(e, "Alerts are on", `You will now get an email here when a company posts a job, or when a job seeker or company signs up.`, BRAND)));
    const failed = list.filter((_, i) => !sent[i]);
    if (failed.length) return json({ ok: false, error: `Saved, but the test email to ${failed.join(", ")} could not be sent.`, view: await viewFor(s) }, 502);
    return json({ ok: true, view: await viewFor(s) });
  }
  if (courseVideos) {
    const course = COURSES.find((c) => c.id === courseVideos.courseId);
    if (!course || !Array.isArray(courseVideos.links)) return fail("Bad request.");
    const ids: string[] = [];
    for (let i = 0; i < course.lessons.length; i++) {
      const raw = typeof courseVideos.links[i] === "string" ? (courseVideos.links[i] as string).trim().slice(0, 300) : "";
      const id = raw ? youtubeId(raw) : "";
      if (raw && !id) return fail(`Lesson ${i + 1}: this doesn't look like a YouTube link.`);
      ids.push(id);
    }
    await setRecord("setting", "course_media", { ...(await courseMedia()), [course.id]: ids });
    return json({ ok: true, view: await viewFor(s) });
  }
  if (upiPay) {
    const upiId = typeof upiPay.upiId === "string" ? upiPay.upiId.trim().slice(0, 80) : "";
    const payee = typeof upiPay.payee === "string" ? upiPay.payee.trim().slice(0, 60) : "";
    if (upiId && !/^[a-zA-Z0-9.\-_]{2,64}@[a-zA-Z][a-zA-Z0-9.]{1,40}$/.test(upiId)) return fail("Enter a UPI ID like yourname@okhdfcbank.");
    if (upiPay.on && (!upiId || !payee)) return fail("Add your UPI ID and the account holder name before switching UPI payments on.");
    await setRecord("setting", "upi_pay", { upiId, payee, on: upiPay.on === true });
    return json({ ok: true, view: await viewFor(s) });
  }
  if (tax) {
    const txt = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
    const gstin = txt(tax.gstin, 15).toUpperCase();
    const rate = Number(tax.rate);
    const next: TaxSetting = {
      on: tax.on === true, gstin, legalName: txt(tax.legalName, 120), address: txt(tax.address, 300),
      rate: Number.isFinite(rate) ? Math.round(rate * 100) / 100 : DEFAULT_TAX.rate,
      company: tax.company === "inclusive" ? "inclusive" : "exclusive",
      candidate: tax.candidate === "exclusive" ? "exclusive" : "inclusive",
    };
    if (gstin && !GSTIN_RE.test(gstin)) return fail("This GSTIN doesn't look right. It has 15 characters, like 07ABCDE1234F1Z5.");
    if (!(next.rate > 0 && next.rate <= 28)) return fail("Enter a GST rate between 0 and 28%.");
    if (next.on && (!gstin || !next.legalName || !next.address)) return fail("Add your GSTIN, legal name and registered address before switching GST on.");
    await setRecord("setting", "tax", next);
    return json({ ok: true, view: await viewFor(s) });
  }
  if (Array.isArray(planCoupons)) {
    if (planCoupons.length > 200) return fail("Too many codes.");
    const next: PlanCoupon[] = [];
    for (const c of planCoupons) {
      const code = normCode(c?.code);
      if (code.length < 3) return fail("Each code needs at least 3 letters or digits.");
      if (next.some((y) => y.code === code)) return fail(`The code ${code} is listed twice.`);
      const kind = c.kind === "flat" ? "flat" : "pct";
      const value = Math.round(Number(c.value) * 100) / 100;
      if (!(value > 0) || (kind === "pct" && value > 100) || (kind === "flat" && value > 1000000)) return fail(`${code}: enter a discount above 0${kind === "pct" ? " and up to 100%" : ""}.`);
      const validTill = typeof c.validTill === "string" && /^\d{4}-\d{2}-\d{2}$/.test(c.validTill) ? c.validTill : "";
      const maxUses = Math.max(0, Math.floor(Number(c.maxUses) || 0));
      const companyId = typeof c.companyId === "string" && c.companyId ? c.companyId.slice(0, 40) : undefined;
      const candidateId = !companyId && typeof c.candidateId === "string" && c.candidateId ? c.candidateId.slice(0, 40) : undefined;
      const ids = COUPON_FOR.map((y) => y.id);
      let appliesTo = (Array.isArray(c.appliesTo) ? c.appliesTo : ["plan"]).filter((y): y is CouponFor => ids.includes(y as CouponFor));
      if (companyId) appliesTo = appliesTo.filter((y) => COUPON_FOR.find((z) => z.id === y)!.who === "company");
      if (candidateId) appliesTo = appliesTo.filter((y) => COUPON_FOR.find((z) => z.id === y)!.who === "candidate");
      if (!companyId) appliesTo = appliesTo.filter((y) => y !== "joining");
      if (!appliesTo.length) return fail(`${code}: choose what the code works on${companyId ? " (plan, unlock or joining fee)" : candidateId ? " (courses or live sessions)" : ""}.`);
      next.push({ ...(companyId ? { companyId } : {}), ...(candidateId ? { candidateId } : {}), appliesTo: [...new Set(appliesTo)], code, kind, value, validTill, maxUses: companyId || candidateId ? 1 : maxUses, active: c.active !== false, note: typeof c.note === "string" ? c.note.trim().slice(0, 120) : "", createdAt: typeof c.createdAt === "string" && c.createdAt ? c.createdAt.slice(0, 10) : todayISO() });
    }
    await setRecord("setting", "plan_coupons", next);
    return json({ ok: true, view: await viewFor(s) });
  }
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
    await setRecord("setting", JOINING_FEE_KEY, { mode, pct, fixed });
    return json({ ok: true, view: await viewFor(s) });
  }
  if (typeof demoMode !== "boolean") return fail("Bad request.");
  if (!demoMode && !passcodeSet()) return fail("Set OWNER_PASSCODE in Hostinger first, so only you can open the owner dashboard.", 409);
  if (!demoMode && !emailReady() && !smsReady()) return fail("Set up email first (SMTP_USER and SMTP_PASS in Hostinger), otherwise nobody can receive a login code.", 409);
  await setRecord("setting", "demo_mode", demoMode);
  return json({ ok: true, view: await viewFor(s) });
}
