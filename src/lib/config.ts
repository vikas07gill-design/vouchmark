import type { Course, SalarySlab } from "./types";

// Brand name and domain. Change these two lines to rebrand the whole site.
export const BRAND = "CareerChinta";
export const DOMAIN = "careerchinta.com";
export const DAILY_INTERVIEW_CAP = 5;

/**
 * Free for now (the owner's decision, 22 December 2026): the browsing plan, contact unlocks, courses
 * and live sessions cost nothing. Only the joining fee is charged. Set to false to bring back the prices below.
 */
export const FREE_NOW: boolean = true;

// ---------- Employer pricing (payments are recorded as paid until Razorpay is live) ----------
/** Browsing plan: see all profiles (contacts masked). */
export const BROWSE_FEE = 1000; // ₹ per month
export const BROWSE_DAYS = 30;
/** Posting a job is free for approved companies. Without a plan a post stays up this many days. */
export const JOB_LIVE_DAYS = 30;
/** Contact unlock: reveals mobile number and email for UNLOCK_DAYS. */
export const UNLOCK_FEE_VERIFIED = 299;
export const UNLOCK_FEE_UNVERIFIED = 99;
export const UNLOCK_DAYS = 30;
export const unlockFeeFor = (status: string) => FREE_NOW ? 0 : (status === "Tested" ? UNLOCK_FEE_VERIFIED : UNLOCK_FEE_UNVERIFIED);

/** Company joining fee when a candidate joins through the platform. The owner can change it on the owner dashboard. */
export type JoiningFee = { mode: "pct" | "fixed"; pct: number; fixed: number };
export const DEFAULT_JOINING_FEE: JoiningFee = { mode: "pct", pct: 5, fixed: 25000 }; // 5% of annual CTC = 60% of one month's salary
export const joiningFeeAmount = (f: JoiningFee, monthlySalary: number) =>
  f.mode === "fixed" ? Math.max(0, Math.round(f.fixed)) : Math.max(0, Math.round((monthlySalary * 12 * f.pct) / 100));
export const joiningFeeLabel = (f: JoiningFee) => (f.mode === "fixed" ? `a fixed ₹${f.fixed.toLocaleString("en-IN")}` : `${f.pct}% of annual CTC`);

/** Joining reward for the candidate, paid out of the company's joining fee. */
export const COUPON_TYPES = ["Movie", "Food"] as const;
export const COUPON_VALUE = 500; // ₹, placeholder
export const REPLACEMENT_DAYS = 90;

export const SALARY_SLABS: SalarySlab[] = [
  { id: "s20", min: 20000, max: 30000, label: "₹20,000 – ₹30,000 / month" },
  { id: "s30", min: 30000, max: 40000, label: "₹30,000 – ₹40,000 / month" },
  { id: "s40", min: 40000, max: 50000, label: "₹40,000 – ₹50,000 / month" },
  { id: "s50", min: 50000, max: 65000, label: "₹50,000 – ₹65,000 / month" },
  { id: "s65", min: 65000, max: 100000, label: "₹65,000 – ₹1,00,000 / month" },
  { id: "s100", min: 100000, max: 200000, label: "₹1,00,000 – ₹2,00,000 / month" },
  { id: "s200", min: 200000, max: 400000, label: "₹2,00,000 – ₹4,00,000 / month" },
  { id: "s400", min: 400000, max: 100000000, label: "₹4,00,000+ / month" },
];
export const slabById = (id?: string) => SALARY_SLABS.find((s) => s.id === id);

// Prices are demo values until pricing is decided.
const COURSE_LIST: Course[] = [
  { id: "gst", title: "GST Filing in Practice", hours: 8, covers: "GSTR-1, GSTR-3B, 2B matching, ITC reversals", price: 999, format: "Live batch", trainer: `${BRAND} team`,
    lessons: ["GST basics and registration", "GSTR-1: outward supplies", "GSTR-3B and payment", "GSTR-2B matching and ITC", "ITC reversals and notices", "Practice: one month end to end"] },
  { id: "tds", title: "TDS Returns End to End", hours: 6, covers: "24Q/26Q, challans, TRACES, correction returns", price: 799, format: "Live batch", trainer: `${BRAND} team`,
    lessons: ["Sections and rates you use daily", "Deduction and challan payment", "24Q and 26Q returns", "TRACES and Form 16/16A", "Correction returns"] },
  { id: "tally", title: "Tally Prime Workflows", hours: 6, covers: "Vouchers, GST setup, cost centres, MIS reports", price: 0, format: "Self-paced", trainer: `${BRAND} team`,
    lessons: ["Company setup and masters", "Vouchers that matter", "GST in Tally", "Cost centres and MIS", "Year-end in Tally"] },
  { id: "busy", title: "Busy Accounting Workflows", hours: 5, covers: "Masters, billing, inventory, GST reports", price: 0, format: "Self-paced", trainer: `${BRAND} team`,
    lessons: ["Masters and billing", "Inventory basics", "GST reports in Busy", "Practice set"] },
  { id: "closing", title: "Book Closing & Finalisation", hours: 10, covers: "Accruals, provisions, depreciation, trial balance to P&L", price: 1499, format: "Live batch", trainer: `${BRAND} team`,
    lessons: ["Month-end checklist", "Accruals and provisions", "Depreciation schedules", "Trial balance review", "From TB to P&L and balance sheet", "Audit-ready file"] },
  { id: "recon", title: "Reconciliations Bootcamp", hours: 4, covers: "Bank, vendor, customer and GST reconciliations", price: 499, format: "Self-paced", trainer: `${BRAND} team`,
    lessons: ["Bank reconciliation", "Vendor and customer ledgers", "GST reconciliation", "Practice set"] },
];
export const COURSES: Course[] = FREE_NOW ? COURSE_LIST.map((c) => ({ ...c, price: 0 })) : COURSE_LIST;
/** What a live session costs today. */
export const sessionFee = (s: { price: number }) => (FREE_NOW ? 0 : s.price);
export const courseById = (id: string) => COURSES.find((c) => c.id === id)!;

export const OWNER = { name: "Owner", title: `${BRAND} admin` };

// ---------- GST ----------
/** Default GST rate (%) for recruitment and training services. The owner sets the real rate in Payments → GST. */
export const GST_RATE = 18;
/**
 * The owner's GST setting. Off until the business is registered.
 * Once on, every new invoice charges GST: companies' prices are before GST (exclusive) and
 * job seekers' course / session prices include GST (inclusive), unless the owner changes that.
 */
export type TaxSetting = {
  on: boolean;
  gstin: string;
  legalName: string;
  address: string;
  rate: number;
  /** How the listed price is read for company purchases (plan, unlock, joining fee). */
  company: "exclusive" | "inclusive";
  /** How the listed price is read for job seekers' purchases (courses, live sessions). */
  candidate: "exclusive" | "inclusive";
};
export const DEFAULT_TAX: TaxSetting = { on: false, gstin: "", legalName: "", address: "", rate: GST_RATE, company: "exclusive", candidate: "inclusive" };
/** What a payment's GST looked like on the day it was billed (kept on the invoice, so later setting changes never alter it). */
export type TaxLine = { rate: number; inclusive: boolean; taxable: number; gst: number; gstin: string; legalName: string; address: string };
export const GSTIN_RE = /^[0-3][0-9][A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
/**
 * Price after any discount -> what the customer pays, in whole rupees.
 * Exclusive: GST is added on top. Inclusive: the price already holds the GST, split out for the invoice.
 */
export function withTax(net: number, rule: Pick<TaxLine, "rate" | "inclusive" | "gstin" | "legalName" | "address"> | undefined): { total: number; tax?: TaxLine } {
  const amount = Math.max(0, Math.round(net));
  if (!rule || !(rule.rate > 0) || amount === 0) return { total: amount };
  if (rule.inclusive) {
    const taxable = Math.round((amount * 100) / (100 + rule.rate));
    return { total: amount, tax: { ...pickRule(rule), taxable, gst: amount - taxable } };
  }
  const gst = Math.round((amount * rule.rate) / 100);
  return { total: amount + gst, tax: { ...pickRule(rule), taxable: amount, gst } };
}
const pickRule = (r: Pick<TaxLine, "rate" | "inclusive" | "gstin" | "legalName" | "address">) => ({ rate: r.rate, inclusive: r.inclusive, gstin: r.gstin, legalName: r.legalName, address: r.address });
/** The rule for a new invoice today, or undefined while GST is off. */
export const taxRuleFor = (t: TaxSetting | undefined, who: "company" | "candidate") =>
  t?.on && t.gstin ? { rate: t.rate, inclusive: t[who] === "inclusive", gstin: t.gstin, legalName: t.legalName, address: t.address } : undefined;

/**
 * Business details shown on the legal pages (Privacy, Terms, Refund, Contact).
 * Fill these in once the business is registered (GST). Empty values are hidden.
 */
export const LEGAL = {
  businessName: BRAND, // legal name once registered, e.g. "XYZ Pvt Ltd"
  entityType: "", // "Sole proprietorship" / "Pvt Ltd" / "LLP"
  address: "", // registered address with PIN
  city: "", // courts with jurisdiction
  email: `support@${DOMAIN}`,
  phone: "",
  grievanceOfficer: "Grievance Officer",
  grievanceEmail: `grievance@${DOMAIN}`,
  hours: "Monday to Saturday, 10:00 AM to 6:00 PM IST",
  effectiveDate: "14 December 2026",
};

// ---------- Money offers for job seekers (bank, card, insurance partners) ----------
/** Each offer stays "Coming soon" until the owner signs an agreement with the partner and turns it live. */
export type MoneyOfferId = "account" | "card" | "health";
export type MoneyOffer = {
  id: MoneyOfferId;
  title: string;
  /** Bank or insurer name, shown once known. */
  partner: string;
  blurb: string;
  /** Partner or affiliate link (https). Never sent to job seekers directly: they go through /api/offer/<id>. */
  link: string;
  live: boolean;
  liveAt?: string;
};
export const DEFAULT_MONEY_OFFERS: MoneyOffer[] = [
  { id: "account", title: "Salary bank account", partner: "", blurb: "A zero-balance salary account to receive your pay from day one of your new job.", link: "", live: false },
  { id: "card", title: "Credit card", partner: "", blurb: "Lifetime-free and cashback credit cards for salaried people.", link: "", live: false },
  { id: "health", title: "Health insurance", partner: "", blurb: "Health cover for you and your family, on top of what your employer gives.", link: "", live: false },
];
export const MONEY_OFFER_IDS = DEFAULT_MONEY_OFFERS.map((o) => o.id);

// ---------- Discount codes ----------
/** What a code can be used on. Joining fee codes are always made for one company. */
export type CouponFor = "plan" | "unlock" | "joining" | "course" | "seminar";
export const COUPON_FOR: { id: CouponFor; label: string; who: "company" | "candidate" }[] = [
  { id: "plan", label: "Browsing plan", who: "company" },
  { id: "unlock", label: "Contact unlock", who: "company" },
  { id: "joining", label: "Joining fee", who: "company" },
  { id: "course", label: "Courses", who: "candidate" },
  { id: "seminar", label: "Live sessions", who: "candidate" },
];
/** Codes made before this setting existed work on the browsing plan only. */
export const couponFor = (c: Pick<PlanCoupon, "appliesTo">): CouponFor[] => (c.appliesTo?.length ? c.appliesTo : ["plan"]);
/** A discount code the owner creates, for the purchases it lists in appliesTo. */
export type PlanCoupon = {
  code: string; // capital letters and digits, e.g. LAUNCH50
  kind: "pct" | "flat"; // % off, or flat ₹ off
  value: number;
  /** Last day the code works (YYYY-MM-DD). Empty = no end date. */
  validTill: string;
  /** How many companies can use it. 0 = no limit. Each company can use a code once. */
  maxUses: number;
  active: boolean;
  note: string;
  createdAt: string;
  /** Specific code: only this company can use it. Empty = general code for all companies. */
  companyId?: string;
  /** Specific code for one job seeker (courses / live sessions). */
  candidateId?: string;
  /** What it works on. Empty = browsing plan only (older codes). */
  appliesTo?: CouponFor[];
};
export const normCode = (v: unknown) => (typeof v === "string" ? v.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 20) : "");
/** Rupees off a price (never more than the price). Defaults to the plan price. */
export const couponDiscount = (c: Pick<PlanCoupon, "kind" | "value">, price = BROWSE_FEE) =>
  Math.min(price, Math.max(0, Math.round(c.kind === "pct" ? (price * Math.min(100, c.value)) / 100 : c.value)));
export const couponLabel = (c: Pick<PlanCoupon, "kind" | "value">) => (c.kind === "pct" ? `${c.value}% off` : `₹${c.value.toLocaleString("en-IN")} off`);
