// The platform's rules in one place. Every change to the data goes through applyAction.
// The server runs it with the logged-in user's identity (the browser also runs it first
// so the screen updates instantly, but only the server's result is kept).
import type { Candidate, Company, CourseId, DbState, Enrollment, Evaluation, GapItem, Hiring, InterviewSlot, JoinClaim, Offer, Payment, Requirement, Role, Seminar, ShortlistEntry } from "./types";
import { isIdDoc } from "./types";
import { mailsFor, maskContacts } from "./hiring";
import { BRAND, BROWSE_DAYS, BROWSE_FEE, COUPON_TYPES, couponDiscount, couponFor, couponLabel, normCode, taxRuleFor, withTax, type CouponFor, type PlanCoupon, type TaxSetting, COUPON_VALUE, DAILY_INTERVIEW_CAP, DEFAULT_JOINING_FEE, FREE_NOW, JOB_LIVE_DAYS, sessionFee, UNLOCK_DAYS, MONEY_OFFER_IDS, courseById, joiningFeeAmount, joiningFeeLabel, unlockFeeFor, type JoiningFee } from "./config";
import { digits10 } from "./format";
import { candidateIssues, companyIssues, fillTemplate, type Target } from "./profileCheck";

export type Ctx = {
  role?: Role;
  id?: string;
  /** Mobile number verified by OTP, for someone who is signing up. */
  phone?: string;
  /** Email verified by a one-time code, for someone who is signing up. */
  email?: string;
  demo: boolean;
  /** Company joining fee rule set by the owner. */
  joiningFee?: JoiningFee;
  /** Owner's discount codes. Only the server knows them. */
  coupons?: PlanCoupon[];
  /** Owner's GST setting. Missing = no GST. */
  tax?: TaxSetting;
  /** Check a code's last date against this day instead of today (a payment approved after the customer paid). */
  couponAsOf?: string;
  now: string;
  today: string;
  uid: (prefix: string) => string;
};

export class Denied extends Error {}
const deny = (msg = "You can't do that."): never => { throw new Denied(msg); };

export const makeCtx = (p: Omit<Ctx, "now" | "today" | "uid">, nonce: string, at = new Date()): Ctx => {
  let n = 0;
  return { ...p, now: at.toISOString(), today: at.toISOString().slice(0, 10), uid: (prefix) => `${prefix}${nonce}${(n++).toString(36)}` };
};

type NewCandidate = Omit<Candidate, "id" | "status" | "gaps" | "verificationRequests" | "createdAt" | "chapter">;
type NewCompany = Pick<Company, "name" | "city" | "address" | "gst" | "contactName" | "phone" | "email">;

export type Actions = {
  createCandidate: [c: NewCandidate];
  createCompany: [c: NewCompany];
  updateCandidate: [id: string, patch: Partial<Candidate>];
  bookSlot: [id: string, date: string, time: string];
  requestVerification: [id: string];
  publishEvaluation: [id: string, ev: Evaluation, gaps: CourseId[]];
  setGapMode: [id: string, courseId: CourseId, mode: GapItem["mode"]];
  requestRetest: [id: string];
  toggleShortlist: [id: string];
  /** Paid actions take an optional discount code as the last argument. */
  unlock: [id: string, coupon?: string];
  buyPlan: [coupon?: string];
  reportJoined: [hid: string, info: { joiningDate: string; monthlySalary: number; designation: string; coupon: "Movie" | "Food"; letterDocId?: string }];
  rejectJoinClaim: [hid: string, note: string];
  markHired: [id: string];
  addRequirement: [r: Omit<Requirement, "id" | "createdAt">];
  applyToJob: [reqId: string];
  acceptApplication: [hid: string, coupon?: string];
  declineApplication: [hid: string];
  /** Owner (or a received UPI payment): invoice paid. With a code, the code's discount is taken off first. */
  markPaid: [pid: string, coupon?: string];
  remind: [pid: string];
  approveCompany: [cid: string];
  proposeSlots: [hid: string, slots: Omit<InterviewSlot, "id" | "round" | "status">[]];
  pickSlot: [hid: string, slotId: string];
  askOtherTime: [hid: string, note: string];
  markResult: [hid: string, outcome: NonNullable<Hiring["result"]>["outcome"], note: string];
  sendOffer: [hid: string, offer: Offer];
  answerOffer: [hid: string, accept: boolean, note?: string];
  shareDocs: [hid: string];
  confirmJoined: [hid: string, ref: string, by?: "company" | "candidate"];
  sendMessage: [hid: string, from: "company" | "candidate", text: string];
  enroll: [courseId: CourseId, coupon?: string];
  /** A lesson's video was watched (about 90%). Without a lesson number, the next unfinished lesson. */
  lessonDone: [courseId: CourseId, lesson?: number];
  toggleSeminar: [seminarId: string, coupon?: string];
  addSeminar: [s: Omit<Seminar, "id" | "registered" | "attended">];
  /** Job seeker pressed Join on a live session: counts as attendance. */
  joinSeminar: [seminarId: string];
  /** Owner: change a session's meeting link, recording, linked lesson. */
  updateSeminar: [seminarId: string, patch: Partial<Pick<Seminar, "link" | "recording" | "lesson" | "courseId">>];
  /** Owner: tick or untick a job seeker's attendance. */
  setAttendance: [seminarId: string, candidateId: string, attended: boolean];
  /** Owner: message one or many job seekers / companies (bell + email). {name}, {missing}, {link} are filled per person. */
  sendNotice: [targets: Target[], subject: string, text: string];
  /** Company (own) or owner: edit company details. */
  updateCompany: [cid: string, patch: Partial<Pick<Company, "name" | "city" | "address" | "gst" | "contactName">>];
};
export type ActionName = keyof Actions;
export type Result = { db: DbState; value?: unknown };

// ---------- helpers ----------
/** Accounts (companies and job seekers) that have used a discount code. Each account can use a code once. */
export const couponUsers = (d: DbState, code: string) => new Set(d.payments.filter((p) => p.couponCode === code).map((p) => p.candidateId || p.companyId));

export type Buyer = { companyId?: string; candidateId?: string };
/** This account and any other account of the same business or person (same GST number or mobile),
 * so a code can't be used again by opening a new account with another email. */
export function sameBuyer(d: DbState, b: Buyer): string[] {
  if (b.candidateId) {
    const me = d.candidates.find((c) => c.id === b.candidateId);
    const ph = digits10(me?.contact.phone ?? "");
    return [b.candidateId, ...d.candidates.filter((c) => c.id !== b.candidateId && ph.length === 10 && digits10(c.contact.phone) === ph).map((c) => c.id)];
  }
  const me = d.companies.find((c) => c.id === b.companyId);
  if (!me) return b.companyId ? [b.companyId] : [];
  const ph = digits10(me.phone), gst = me.gst.trim().toUpperCase();
  return [me.id, ...d.companies.filter((c) => c.id !== me.id && ((gst.length === 15 && c.gst.trim().toUpperCase() === gst) || (ph.length === 10 && digits10(c.phone) === ph))).map((c) => c.id)];
}
const COUPON_WHAT: Record<CouponFor, string> = { plan: "the browsing plan", unlock: "contact unlocks", joining: "joining fees", course: "courses", seminar: "live sessions" };

/** The owner's code if this buyer may use it on this purchase today, otherwise a clear refusal. */
export function checkCoupon(d: DbState, x: Ctx, buyer: Buyer, raw: string, use: CouponFor = "plan"): PlanCoupon {
  const code = normCode(raw);
  if (!x.coupons) deny("Couldn't check the code. Please try again.");
  const c = x.coupons!.find((y) => y.code === code);
  const acct = buyer.candidateId || buyer.companyId || "";
  if (!code || !c || !c.active || !acct) deny("This code is not valid.");
  if ((c!.companyId && c!.companyId !== buyer.companyId) || (c!.candidateId && c!.candidateId !== buyer.candidateId) || (buyer.candidateId && c!.companyId) || (!buyer.candidateId && c!.candidateId)) deny("This code is not valid.");
  if (!couponFor(c!).includes(use) || (use === "joining" && !c!.companyId)) deny(`This code doesn't work on ${COUPON_WHAT[use]}.`);
  if (c!.validTill && c!.validTill < (x.couponAsOf ?? x.today)) deny("This code has expired.");
  const users = couponUsers(d, c!.code);
  if (sameBuyer(d, buyer).some((id) => users.has(id))) deny("You have already used this code.");
  if (c!.maxUses > 0 && users.size >= c!.maxUses) deny("This code has been fully used.");
  return c!;
}

/**
 * The price of a purchase: list price, less any code, plus GST as the owner has set it (whole rupees).
 * extra goes on the invoice (list price, code, discount, GST lines).
 */
export function priceOf(d: DbState, x: Ctx, buyer: Buyer, base: number, use: CouponFor, raw?: unknown, rule?: Parameters<typeof withTax>[1] | null) {
  const code = normCode(raw);
  const cp = code ? checkCoupon(d, x, buyer, code, use) : undefined;
  const discount = cp ? couponDiscount(cp, base) : 0;
  const t = withTax(base - discount, rule === null ? undefined : rule ?? taxRuleFor(x.tax, buyer.candidateId ? "candidate" : "company"));
  const extra: Partial<Payment> = {
    ...(cp || t.tax ? { listPrice: base } : {}),
    ...(cp ? { couponCode: cp.code, discount } : {}),
    ...(t.tax ? { tax: t.tax } : {}),
  };
  return { amount: t.total, cp, extra };
}
const codeNote = (cp?: PlanCoupon) => (cp ? ` · code ${cp.code} (${couponLabel(cp)})` : "");
/** Observation notes: long enough to be useful, short enough to read on a phone. */
/** Shortest time between two finished lessons. */
export const LESSON_GAP_MS = 90000;
export const NOTE_LIMITS = { minNotes: 20, notes: 1200, evaluator: 60 };

const str = (v: unknown, max = 500) => (typeof v === "string" ? v.slice(0, max) : "");
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);

export type Access = "active" | "pending" | "none" | "expired";
/** Is a browsing plan running today? */
export const planRunning = (co: Company | undefined, today: string) => !!co?.subscription && co.subscription.end >= today;

/** active = browsing plan running, or browsing is free (FREE_NOW); pending = awaiting approval; none = approved, no plan bought yet; expired = plan ended. */
export function companyAccess(co: Company | undefined, today: string): Access | undefined {
  if (!co) return undefined;
  if (!co.approved) return "pending";
  if (FREE_NOW || planRunning(co, today)) return "active";
  return co.subscription ? "expired" : "none";
}

/** Is this job post open to job seekers? Posting is free once approved; a plan keeps posts up past JOB_LIVE_DAYS. */
export function jobLive(r: Requirement, co: Company | undefined, today: string) {
  if (!co?.approved) return false;
  return planRunning(co, today) || addDays(r.createdAt, JOB_LIVE_DAYS) > today;
}

/** May this company pay to open a person's contact? Anyone with a plan, or without one for people who applied to its own job. */
export function canUnlock(d: Pick<DbState, "hirings">, co: Company | undefined, candidateId: string, today: string) {
  const access = companyAccess(co, today);
  if (!access || access === "pending") return false;
  return access === "active" || d.hirings.some((h) => h.companyId === co!.id && h.candidateId === candidateId && !!h.requirementId);
}

/** Days the company's oldest unpaid invoice is past its due date (0 if none). */
export function overdueDays(d: DbState, companyId: string, today: string) {
  const due = d.payments.filter((p) => p.companyId === companyId && !p.paidAt && p.dueDate < today).map((p) => p.dueDate).sort()[0];
  return due ? Math.round((Date.parse(today) - Date.parse(due)) / 86400000) : 0;
}
export const OVERDUE_PAUSE_DAYS = 15;
const notOverdue = (d: DbState, co: Company, today: string) => {
  if (overdueDays(d, co.id, today) > OVERDUE_PAUSE_DAYS) deny(`New unlocks are paused because an invoice is more than ${OVERDUE_PAUSE_DAYS} days overdue. Please settle it on the Billing page.`);
};

export const addDays = (iso: string, n: number) => new Date(Date.parse(iso.slice(0, 10)) + n * 86400000).toISOString().slice(0, 10);
/** Last day an unlocked contact stays open. */
export const unlockEnd = (s: ShortlistEntry) => s.expiresAt ?? addDays(s.unlockedAt ?? s.addedAt, UNLOCK_DAYS - 1);
/** True while the employer may see this candidate's mobile number and email. Hired stays open. */
export const unlockActive = (s: ShortlistEntry | undefined, today: string) =>
  !!s && (s.status === "Hired" || (s.status === "Unlocked" && unlockEnd(s) >= today));

function who(d: DbState, x: Ctx) {
  const owner = x.role === "owner";
  const co = x.role === "company" ? d.companies.find((c) => c.id === x.id) : undefined;
  const me = x.role === "candidate" ? d.candidates.find((c) => c.id === x.id) : undefined;
  const access = companyAccess(co, x.today);
  return { owner, co, me, canAct: owner || access === "active" };
}

const pay = (x: Ctx, companyId: string, kind: Payment["kind"], amount: number, note: string, paid: boolean, dueDays = 0): Payment => ({
  id: x.uid("p"), companyId, kind, amount, note, raisedAt: x.today,
  dueDate: new Date(Date.parse(x.today) + dueDays * 86400000).toISOString().slice(0, 10), paidAt: paid ? x.today : undefined, reminders: 0,
});

const mails = (x: Ctx, kind: string, h: Hiring, c: Candidate | undefined, extra?: Record<string, string>) =>
  c ? mailsFor(kind, h, c, extra).map((m) => ({ ...m, id: x.uid("m"), at: x.now })) : [];

/** Change one hiring card, log the event and the automatic emails. */
function onCard(d: DbState, x: Ctx, hid: string, by: "company" | "candidate" | "system", text: string, fn: (h: Hiring) => Hiring, mail?: string, extra?: Record<string, string>): DbState {
  return {
    ...d,
    hirings: d.hirings.map((h) => {
      if (h.id !== hid) return h;
      const nh = fn(h);
      const c = d.candidates.find((y) => y.id === h.candidateId);
      return { ...nh, updatedAt: x.now, events: text ? [...nh.events, { at: x.now, by, text }] : nh.events, emails: [...nh.emails, ...(mail ? mails(x, mail, nh, c, extra) : [])] };
    }),
  };
}

/** Opens contact access + a hiring card (or upgrades an application). */
function openCard(d: DbState, x: Ctx, candidateId: string, companyId: string, existing?: Hiring, coupon?: unknown): DbState {
  const c = d.candidates.find((y) => y.id === candidateId);
  const company = d.companies.find((y) => y.id === companyId);
  if (!c || !company) return deny("Not found.");
  const has = d.shortlist.find((s) => s.candidateId === candidateId && s.companyId === companyId);
  if (has && unlockActive(has, x.today)) return d; // already paid for and still open
  const renewing = !!has && has.status === "Unlocked";
  const fee = unlockFeeFor(c.status);
  const tag = c.status === "Tested" ? "Verified" : "Unverified";
  const open = { status: "Unlocked" as const, unlockedAt: x.today, expiresAt: addDays(x.today, UNLOCK_DAYS - 1), fee };
  const shortlist = has
    ? d.shortlist.map((s) => (s === has ? { ...s, ...open } : s))
    : [...d.shortlist, { companyId, candidateId, addedAt: x.today, ...open }];
  const pr = priceOf(d, x, { companyId }, fee, "unlock", fee > 0 ? coupon : undefined);
  const payments = fee === 0 ? d.payments : [{ ...pay(x, companyId, "Unlock", pr.amount, `${renewing ? "Renewed unlock" : "Unlock"} (${tag}, ${UNLOCK_DAYS} days): ${c.contact.fullName} (${c.id.toUpperCase()})${codeNote(pr.cp)}`, true), ...pr.extra }, ...d.payments];
  let hirings = d.hirings;
  const h0 = existing ?? d.hirings.find((h) => h.candidateId === candidateId && h.companyId === companyId);
  if (h0 && h0.stage !== "Applied") {
    // Renewal: the hiring card carries on where it was.
    hirings = d.hirings.map((h) => (h.id === h0.id ? { ...h0, updatedAt: x.now, events: [...h0.events, { at: x.now, by: "company" as const, text: `Contact unlocked again for ${UNLOCK_DAYS} days.` }] } : h));
  } else if (h0) {
    const nh: Hiring = { ...h0, stage: "Unlocked", updatedAt: x.now, events: [...h0.events, { at: x.now, by: "company", text: "Application accepted. Contact unlocked." }] };
    nh.emails = [...h0.emails, ...mails(x, "unlocked", nh, c)];
    hirings = d.hirings.map((h) => (h.id === h0.id ? nh : h));
  } else {
    const h: Hiring = {
      id: x.uid("h"), candidateId, companyId, company: company.name, role: c.role, stage: "Unlocked", round: 1, slots: [],
      events: [{ at: x.now, by: "company", text: "Contact unlocked. Hiring card opened." }], messages: [], emails: [], createdAt: x.now, updatedAt: x.now,
    };
    h.emails = mails(x, "unlocked", h, c);
    hirings = [h, ...d.hirings];
  }
  return { ...d, shortlist, payments, hirings };
}

const patchCandidate = (d: DbState, id: string, fn: (c: Candidate) => Candidate): DbState => ({ ...d, candidates: d.candidates.map((c) => (c.id === id ? fn(c) : c)) });

/** Fields a job seeker may change on their own profile. Badge, status, test result and phone are platform-controlled. */
function cleanSelfPatch(c: Candidate, p: Partial<Candidate>): Partial<Candidate> {
  const out: Partial<Candidate> = {};
  if (p.role !== undefined) out.role = str(p.role, 80);
  if (p.city !== undefined) out.city = str(p.city, 80);
  if (p.experienceYears !== undefined) out.experienceYears = Math.max(0, Math.min(60, num(p.experienceYears)));
  if (p.expectedSalary !== undefined) out.expectedSalary = Math.max(0, num(p.expectedSalary));
  if (p.skills !== undefined && c.status === "Untested" && Array.isArray(p.skills)) out.skills = p.skills.slice(0, 20);
  if (p.moneyNotify !== undefined && Array.isArray(p.moneyNotify)) out.moneyNotify = [...new Set(p.moneyNotify.filter((v) => MONEY_OFFER_IDS.includes(v)))];
  if (p.prepDone !== undefined && Array.isArray(p.prepDone)) out.prepDone = p.prepDone.map((v) => str(v, 120)).slice(0, 50);
  if (p.contact) out.contact = { ...c.contact, fullName: str(p.contact.fullName, 80) || c.contact.fullName, email: c.contact.email || str(p.contact.email, 120), currentEmployer: str(p.contact.currentEmployer, 120), resumeFile: str(p.contact.resumeFile, 200) };
  if ("slot" in p && p.slot === undefined && c.status === "Pending Review") { out.slot = undefined; out.status = c.evaluation ? "Tested" : "Untested"; }
  if (p.resume) {
    // Document "verified" ticks are set only by the evaluator: keep the old value.
    const old = c.resume?.docs ?? {};
    // A checked document can't be swapped: its file, type and name stay as they were checked
    // (only "private" and the shares can change). Anything else starts unverified.
    const docs = Object.fromEntries(Object.entries(p.resume.docs ?? {}).map(([k, m0]) => {
      const was = old[k]?.verified ? old[k] : undefined;
      const m = was ? { ...was, private: m0.private, shares: m0.shares } : m0;
      return [k, {
      ...m, verified: !!was, verifiedAt: was?.verifiedAt,
      ...(isIdDoc(m.kind) ? { private: true } : {}),
      shares: Array.isArray(m.shares) ? m.shares.slice(0, 20).map((s) => ({ companyId: str(s.companyId, 40), company: str(s.company, 120), until: str(s.until, 10) })) : undefined,
    }]; }));
    // A platform-verified job keeps its company, title and start month: only duties and end date can change.
    const verifiedJobs = new Map((c.resume?.jobs ?? []).filter((j) => j.verifiedBy).map((j) => [j.id, j]));
    const jobs = (p.resume.jobs ?? []).map((j) => {
      const v = verifiedJobs.get(j.id);
      return v ? { ...j, company: v.company, title: v.title, from: v.from, verifiedBy: v.verifiedBy } : { ...j, verifiedBy: undefined };
    });
    // "<Brand> certificate: ..." lines are added by the platform when a course is finished; they can't be typed in.
    const ours = (t: unknown) => typeof t === "string" && t.trim().toLowerCase().startsWith(`${BRAND} certificate`.toLowerCase());
    const earned = (c.resume?.certifications ?? []).filter(ours);
    const certifications = [...(Array.isArray(p.resume.certifications) ? p.resume.certifications : []).filter((t) => !ours(t)), ...earned];
    // The profile photo is public, so it may only point at an actual photo (never an ID card).
    const photoDocId = p.resume.photoDocId && docs[p.resume.photoDocId]?.kind === "photo" ? p.resume.photoDocId : undefined;
    out.resume = { ...p.resume, docs, jobs, certifications, photoDocId };
  }
  return out;
}

// ---------- the actions ----------
export function applyAction<N extends ActionName>(d: DbState, x: Ctx, name: N, args: Actions[N]): Result {
  const w = who(d, x);
  const a = args as unknown[];
  const hiring = (hid: unknown) => d.hirings.find((h) => h.id === hid) ?? deny("Hiring card not found.");
  const asCompanyOn = (hid: unknown) => { const h = hiring(hid); if (!w.owner && h.companyId !== w.co?.id) deny(); return h; };
  /** Interview, result and offer steps: only after the application is accepted (contact unlocked). */
  const pastApplied = (h: Hiring) => { if (h.stage === "Applied") deny("Accept the application (unlock the contact) first."); if (h.stage === "Not selected" || h.stage === "Withdrawn") deny("This hiring card is closed."); return h; };
  const asCandidateOn = (hid: unknown) => { const h = hiring(hid); if (h.candidateId !== w.me?.id) deny(); return h; };
  const selfOrOwner = (id: unknown) => { if (!w.owner && w.me?.id !== id) deny(); return id as string; };
  const needCompany = () => w.co ?? deny("Log in as an employer.");
  const needMe = () => w.me ?? deny("Log in as a job seeker.");
  const needOwner = () => (w.owner ? true : deny());

  switch (name) {
    case "createCandidate": {
      const input = a[0] as NewCandidate;
      if (x.role && x.role !== "candidate") deny("Log out first.");
      if (w.me) deny("You already have a profile.");
      if (!x.phone && !x.email && !x.demo) deny("Verify your email or mobile number first.");
      const phone = x.phone ?? str(input.contact?.phone, 20);
      const email = x.email ?? str(input.contact?.email, 120);
      if (digits10(phone).length !== 10) deny("Enter a valid mobile number.");
      if (d.candidates.some((c) => digits10(c.contact.phone) === digits10(phone))) deny("This number already has a profile. Log in instead.");
      if (email && d.candidates.some((c) => c.contact.email.trim().toLowerCase() === email.trim().toLowerCase())) deny("This email already has a profile. Log in instead.");
      const id = x.uid("vm");
      const c: Candidate = {
        id, chapter: "finance", status: "Untested", gaps: [], verificationRequests: 0, createdAt: x.today,
        shareCode: x.uid("").slice(-10).padStart(10, "x"),
        role: str(input.role, 80), city: str(input.city, 80), experienceYears: Math.max(0, num(input.experienceYears)), skills: Array.isArray(input.skills) ? input.skills.slice(0, 20) : [],
        expectedSalary: Math.max(0, num(input.expectedSalary)),
        contact: { fullName: str(input.contact?.fullName, 80), phone, phoneVerified: !!x.phone, email, currentEmployer: str(input.contact?.currentEmployer, 120), resumeFile: str(input.contact?.resumeFile, 200) },
      };
      if (!c.contact.fullName) deny("Enter your name.");
      return { db: { ...d, candidates: [c, ...d.candidates] }, value: id };
    }
    case "createCompany": {
      const input = a[0] as NewCompany;
      if (x.role && x.role !== "company") deny("Log out first.");
      if (w.co) deny("You already have an employer account.");
      if (!x.phone && !x.email && !x.demo) deny("Verify your email or mobile number first.");
      const phone = x.phone ?? str(input.phone, 20);
      const email = x.email ?? str(input.email, 120);
      if (digits10(phone).length !== 10) deny("Enter a valid mobile number.");
      if (d.companies.some((c) => digits10(c.phone) === digits10(phone))) deny("This number already has an employer account. Log in instead.");
      if (email && d.companies.some((c) => c.email.trim().toLowerCase() === email.trim().toLowerCase())) deny("This email already has an employer account. Log in instead.");
      const co: Company = {
        id: x.uid("co"), name: str(input.name, 120), city: str(input.city, 80), address: str(input.address, 300), gst: str(input.gst, 20).toUpperCase(),
        contactName: str(input.contactName, 80), phone, phoneVerified: !!x.phone, email, approved: false, joinedAt: x.today, lastLogin: x.today,
      };
      if (!co.name) deny("Enter the company name.");
      return { db: { ...d, companies: [co, ...d.companies] }, value: co.id };
    }
    case "updateCandidate": {
      const [id, patch] = a as Actions["updateCandidate"];
      const c = d.candidates.find((y) => y.id === id) ?? deny("Profile not found.");
      if (w.owner) {
        // Stamp when a document is checked, so the job seeker gets a notification.
        const old = c.resume?.docs ?? {};
        const resume = patch.resume && { ...patch.resume, docs: Object.fromEntries(Object.entries(patch.resume.docs ?? {}).map(([k, m]) => [k, m.verified && !old[k]?.verified ? { ...m, verifiedAt: x.today } : m])) };
        return { db: patchCandidate(d, id, (y) => ({ ...y, ...patch, ...(resume ? { resume } : {}), id: y.id })) };
      }
      if (w.me?.id !== id) deny();
      return { db: patchCandidate(d, id, (y) => ({ ...y, ...cleanSelfPatch(c, patch) })) };
    }
    case "bookSlot": {
      const [id, date, time] = a as Actions["bookSlot"];
      selfOrOwner(id);
      const pending = d.candidates.filter((c) => c.slot?.date === date && c.status === "Pending Review" && c.id !== id);
      if (pending.length >= DAILY_INTERVIEW_CAP) return { db: d, value: { ok: false, reason: "All interview slots for this day are taken." } };
      if (pending.some((c) => c.slot?.time === time)) return { db: d, value: { ok: false, reason: "That time is already booked." } };
      if (date < x.today) return { db: d, value: { ok: false, reason: "Pick a future date." } };
      return { db: patchCandidate(d, id, (c) => ({ ...c, slot: { date: str(date, 10), time: str(time, 5) }, status: "Pending Review", retestRequested: false })), value: { ok: true } };
    }
    case "requestVerification": {
      if (!w.canAct || !w.co) deny("Your employer account isn't active.");
      return { db: patchCandidate(d, a[0] as string, (c) => ({ ...c, verificationRequests: c.verificationRequests + 1 })) };
    }
    case "publishEvaluation": {
      needOwner();
      const [id, ev0, gaps] = a as Actions["publishEvaluation"];
      const ev = { ...ev0, evaluator: str(ev0?.evaluator, NOTE_LIMITS.evaluator).trim(), notes: str(ev0?.notes, NOTE_LIMITS.notes).trim() };
      if (ev.notes.length < NOTE_LIMITS.minNotes) deny("Write at least a couple of sentences of observation notes.");
      if (!ev.evaluator) deny("Choose who took the interview.");
      return {
        db: patchCandidate(d, id, (c) => ({
          ...c, status: "Tested", evaluation: ev, slot: undefined, retestRequested: false,
          gaps: gaps.map((g) => c.gaps.find((y) => y.courseId === g && y.mode !== "completed") ?? { courseId: g, mode: "not-started" }),
        })),
      };
    }
    case "setGapMode": {
      const [id, courseId, mode] = a as Actions["setGapMode"];
      selfOrOwner(id);
      if (!w.owner && mode === "completed") deny("A course is marked complete when you finish its lessons.");
      return { db: patchCandidate(d, id, (c) => ({ ...c, gaps: c.gaps.map((g) => (g.courseId === courseId && g.mode !== "completed" ? { ...g, mode } : g)) })) };
    }
    case "requestRetest":
      selfOrOwner(a[0]);
      return { db: patchCandidate(d, a[0] as string, (c) => ({ ...c, retestRequested: true })) };
    case "toggleShortlist": {
      const co = needCompany();
      const id = a[0] as string;
      if (!d.candidates.some((c) => c.id === id)) deny("Profile not found.");
      const has = d.shortlist.find((s) => s.candidateId === id && s.companyId === co.id);
      // Adding someone needs the browsing plan (a shortlisted profile is sent to the company even without one).
      if (!has && !w.canAct) deny("Buy the browsing plan to shortlist profiles.");
      if (has && has.status !== "Shortlisted") return { db: d };
      return { db: { ...d, shortlist: has ? d.shortlist.filter((s) => s !== has) : [...d.shortlist, { companyId: co.id, candidateId: id, status: "Shortlisted", addedAt: x.today }] } };
    }
    case "unlock": {
      const co = needCompany();
      if (!canUnlock(d, co, str(a[0]), x.today)) deny("Start the browsing plan to unlock this profile.");
      const c = d.candidates.find((y) => y.id === a[0]) ?? deny("Profile not found.");
      notOverdue(d, co, x.today);
      return { db: openCard(d, x, c.id, co.id, undefined, a[1]) };
    }
    case "buyPlan": {
      const co = needCompany();
      if (!co.approved) deny("Your company is awaiting approval. You can buy the plan once it's approved.");
      if (FREE_NOW) deny("Searching profiles and opening contacts is free right now, so you don't need a plan.");
      const pr = priceOf(d, x, { companyId: co.id }, BROWSE_FEE, "plan", a[0]);
      const { cp, amount } = pr;
      const sub = co.subscription;
      const running = sub && sub.end >= x.today && (sub.amount > 0 || !!sub.coupon);
      const start = running ? sub!.start : x.today;
      const end = addDays(running ? addDays(sub!.end, 1) : x.today, BROWSE_DAYS - 1);
      const p = { ...pay(x, co.id, "Subscription", amount, `Browsing plan, ${BROWSE_DAYS} days (to ${end})${codeNote(cp)}`, true), ...pr.extra };
      return {
        db: {
          ...d,
          companies: d.companies.map((c) => (c.id === co.id ? { ...c, subscription: { plan: "Browsing plan", amount, start, end, autoRenew: false, ...(cp ? { coupon: cp.code } : {}) } } : c)),
          payments: [p, ...d.payments],
        },
      };
    }
    case "reportJoined": {
      const [hid, info] = a as Actions["reportJoined"];
      const h = asCandidateOn(hid);
      if (h.stage === "Applied" || h.stage === "Not selected" || h.stage === "Withdrawn") deny("You can report joining once this company has unlocked your profile.");
      const coupon = COUPON_TYPES.includes(info?.coupon) ? info.coupon : "Movie";
      if (h.joinClaim && h.joinClaim.status !== "Not confirmed") {
        // Already reported or confirmed: only the coupon choice can change, until it is issued.
        if (h.joinClaim.couponCode) return { db: d };
        return { db: onCard(d, x, hid, "candidate", "", (y) => ({ ...y, joinClaim: { ...y.joinClaim!, coupon } })) };
      }
      const claim: JoinClaim = {
        status: h.stage === "Joined" ? "Employer Confirmed" : "Submitted",
        joiningDate: str(info?.joiningDate, 10) || x.today,
        monthlySalary: Math.max(0, num(info?.monthlySalary)),
        designation: str(info?.designation, 80) || h.role,
        coupon, submittedAt: x.today, confirmedAt: h.stage === "Joined" ? x.today : undefined,
        letterDocId: info?.letterDocId && w.me!.resume?.docs[info.letterDocId] ? info.letterDocId : undefined,
      };
      let base = d;
      if (h.stage === "Joined") {
        // Joined before the coupon flow existed: link its fee (or raise one) so the coupon can be released.
        const name = w.me!.contact.fullName;
        const old = d.payments.find((p) => p.companyId === h.companyId && (p.kind === "Placement fee" || p.kind === "Joining fee") && p.note.includes(name) && !d.hirings.some((y) => y.joinClaim?.feePaymentId === p.id));
        if (old) {
          claim.feePaymentId = old.id;
          if (old.paidAt) Object.assign(claim, { status: "Fee Settled & Coupon Issued", couponCode: `${coupon.toUpperCase()}-${x.uid("").slice(-6).toUpperCase()}`, couponValue: COUPON_VALUE, issuedAt: x.today });
        }
        else {
          const rule = x.joiningFee ?? DEFAULT_JOINING_FEE;
          const pr = priceOf(d, x, { companyId: h.companyId }, joiningFeeAmount(rule, h.offer?.monthlySalary || claim.monthlySalary), "joining");
          const p = { ...pay(x, h.companyId, "Joining fee", pr.amount, `Joining fee: ${name}, ${claim.designation} (${joiningFeeLabel(rule)})`, false, 15), ...pr.extra };
          claim.feePaymentId = p.id;
          base = { ...d, payments: [p, ...d.payments] };
        }
      }
      return { db: onCard(base, x, hid, "candidate", h.stage === "Joined" ? "Candidate claimed the joining coupon." : `Candidate pressed "I Joined" (joining ${claim.joiningDate}). Waiting for the company to confirm.`, (y) => ({ ...y, joinClaim: claim })) };
    }
    case "rejectJoinClaim": {
      const [hid, raw] = a as Actions["rejectJoinClaim"];
      const h = asCompanyOn(hid);
      if (h.joinClaim?.status !== "Submitted") deny("There is no joining report to answer.");
      const note = str(raw, 300);
      return { db: onCard(d, x, hid, "company", `Company did not confirm the joining${note ? `: "${note}"` : "."}`, (y) => ({ ...y, joinClaim: { ...y.joinClaim!, status: "Not confirmed", note } })) };
    }
    case "markHired":
      // Closed: "Hired" kept contacts open for good without a joining fee. A hire now goes
      // through "Confirm joining" on the hiring card, which raises the joining fee.
      return deny("Confirm the joining on the hiring card instead.");
    case "addRequirement": {
      const co = needCompany();
      if (!co.approved) deny("You can post jobs once your company is approved."); // free: no plan needed
      const r = a[0] as Actions["addRequirement"][0];
      const req: Requirement = {
        id: x.uid("rq"), companyId: co.id, company: co.name, city: str(r.city, 80), role: str(r.role, 80), tier: r.tier, slabId: str(r.slabId, 10),
        skills: Array.isArray(r.skills) ? r.skills.slice(0, 20) : [], openings: Math.max(1, Math.min(500, num(r.openings))), urgency: r.urgency,
        contactName: str(r.contactName, 80), phone: str(r.phone, 20), createdAt: x.today,
        ...(str(r.details, 4000).trim() ? { details: str(r.details, 4000).split("\n").map((l) => l.trim().slice(0, 220)).filter(Boolean).slice(0, 15).join("\n") } : {}),
      };
      return { db: { ...d, requirements: [req, ...d.requirements] } };
    }
    case "applyToJob": {
      const c = needMe();
      const req = d.requirements.find((r) => r.id === a[0]) ?? deny("Job not found.");
      const dup = d.hirings.find((h) => h.candidateId === c.id && h.companyId === req.companyId);
      if (dup) return { db: d, value: dup.id };
      if (!jobLive(req, d.companies.find((y) => y.id === req.companyId), x.today)) deny("This job is closed.");
      const h: Hiring = {
        id: x.uid("h"), candidateId: c.id, companyId: req.companyId, requirementId: req.id, company: req.company, role: req.role, stage: "Applied", round: 1, slots: [],
        events: [{ at: x.now, by: "candidate", text: `Applied to the job post: ${req.role}, ${req.city}.` }], messages: [], emails: [], createdAt: x.now, updatedAt: x.now,
      };
      h.emails = mails(x, "applied", h, c);
      return { db: { ...d, hirings: [h, ...d.hirings] }, value: h.id };
    }
    case "acceptApplication": {
      const h = asCompanyOn(a[0]);
      if (!w.owner && !w.co?.approved) deny("Your employer account isn't active."); // applicants need only the unlock fee, not the plan
      if (w.co) notOverdue(d, w.co, x.today);
      return { db: openCard(d, x, h.candidateId, h.companyId, h, a[1]) };
    }
    case "declineApplication":
      asCompanyOn(a[0]);
      return { db: onCard(d, x, a[0] as string, "company", "Application declined.", (h) => ({ ...h, stage: "Not selected", result: { outcome: "Not selected", note: "" } }), "result") };
    case "markPaid": {
      needOwner();
      const p = d.payments.find((y) => y.id === a[0]);
      if (!p || p.paidAt) return { db: d };
      let paid: Payment = { ...p, paidAt: x.today };
      if (normCode(a[1])) {
        // A code on an invoice that is already raised: take its discount off the list price, keep the invoice's own GST.
        if (p.couponCode) deny("A code is already applied to this invoice.");
        const base = p.listPrice ?? p.amount;
        const use: CouponFor = p.kind === "Subscription" ? "plan" : p.kind === "Unlock" ? "unlock" : p.kind === "Course fee" ? "course" : p.kind === "Seminar fee" ? "seminar" : "joining";
        const pr = priceOf(d, x, p.candidateId ? { candidateId: p.candidateId } : { companyId: p.companyId }, base, use, a[1], p.tax ?? null);
        paid = { ...paid, amount: pr.amount, note: p.note + codeNote(pr.cp), ...pr.extra };
      }
      let nd: DbState = { ...d, payments: d.payments.map((y) => (y === p ? paid : y)) };
      // Joining fee received: release the candidate's movie / food coupon.
      const h = d.hirings.find((y) => y.joinClaim?.feePaymentId === p.id);
      if (h) {
        const code = `${(h.joinClaim!.coupon ?? "Movie").toUpperCase()}-${x.uid("").slice(-6).toUpperCase()}`;
        nd = onCard(nd, x, h.id, "system", `Joining fee received. ${h.joinClaim!.coupon ?? "Movie"} coupon issued to the candidate.`, (y) => ({
          ...y, joinClaim: { ...y.joinClaim!, status: "Fee Settled & Coupon Issued", couponCode: code, couponValue: COUPON_VALUE, issuedAt: x.today },
        }));
      }
      return { db: nd };
    }
    case "remind":
      needOwner();
      return { db: { ...d, payments: d.payments.map((p) => (p.id === a[0] ? { ...p, reminders: p.reminders + 1 } : p)) } };
    case "approveCompany":
      needOwner();
      return {
        db: {
          ...d,
          // Approval only; the company then buys the ₹1,000/month browsing plan itself.
          companies: d.companies.map((c) => (c.id === a[0] ? { ...c, approved: true } : c)),
        },
      };
    case "proposeSlots": {
      const [hid, slots] = a as Actions["proposeSlots"];
      pastApplied(asCompanyOn(hid));
      if (!Array.isArray(slots) || !slots.length) deny("Add at least one slot.");
      const clean = slots.slice(0, 5).map((s) => ({ date: str(s.date, 10), time: str(s.time, 5), mode: s.mode, place: str(s.place, 300) }));
      return {
        db: onCard(d, x, hid, "company", `Proposed ${clean.length} interview slot${clean.length > 1 ? "s" : ""}.`, (h) => ({
          ...h, stage: "Interview proposed",
          slots: [...h.slots.filter((s) => !(s.round === h.round && s.status === "proposed")), ...clean.map((s) => ({ ...s, id: x.uid("s"), round: h.round, status: "proposed" as const }))],
        }), "slots"),
      };
    }
    case "pickSlot": {
      const [hid, slotId] = a as Actions["pickSlot"];
      const h = asCandidateOn(hid);
      if (!h.slots.some((s) => s.id === slotId && s.status === "proposed")) deny("That slot is no longer open.");
      return {
        db: onCard(d, x, hid, "candidate", "Picked an interview slot. Both sides were emailed.", (y) => ({
          ...y, stage: "Interview confirmed", slots: y.slots.map((s) => (s.round !== y.round ? s : { ...s, status: s.id === slotId ? "confirmed" : "skipped" })),
        }), "confirmed"),
      };
    }
    case "askOtherTime": {
      const [hid, raw] = a as Actions["askOtherTime"];
      asCandidateOn(hid);
      const note = str(raw, 300);
      return {
        db: onCard(d, x, hid, "candidate", `Asked for another time: "${note}"`, (h) => ({
          ...h, stage: "Unlocked", slots: h.slots.map((s) => (s.round === h.round && s.status === "proposed" ? { ...s, status: "skipped" } : s)),
        }), "reschedule", { note }),
      };
    }
    case "markResult": {
      const [hid, outcome, raw] = a as Actions["markResult"];
      pastApplied(asCompanyOn(hid));
      const note = str(raw, 500);
      return {
        db: onCard(d, x, hid, "company", `Interview result: ${outcome}.`, (h) => ({
          ...h, result: { outcome, note },
          stage: outcome === "Not selected" ? "Not selected" : outcome === "Next round" ? "Unlocked" : "Interview done",
          round: outcome === "Next round" ? h.round + 1 : h.round,
        }), "result"),
      };
    }
    case "sendOffer": {
      const [hid, o] = a as Actions["sendOffer"];
      pastApplied(asCompanyOn(hid));
      const offer: Offer = { monthlySalary: Math.max(0, num(o.monthlySalary)), joiningDate: str(o.joiningDate, 10), designation: str(o.designation, 80), note: str(o.note, 500) };
      return { db: onCard(d, x, hid, "company", `Offer sent: ${offer.designation}, joining ${offer.joiningDate}.`, (h) => ({ ...h, offer, stage: "Offer sent" }), "offer") };
    }
    case "answerOffer": {
      const [hid, accept, raw] = a as Actions["answerOffer"];
      const h = asCandidateOn(hid);
      if (h.stage !== "Offer sent") deny("There's no open offer.");
      const note = str(raw, 300);
      return { db: onCard(d, x, hid, "candidate", accept ? "Offer accepted." : `Offer declined${note ? `: "${note}"` : "."}`, (y) => ({ ...y, stage: accept ? "Offer accepted" : "Withdrawn" }), accept ? "offer-accepted" : "offer-declined", { note }) };
    }
    case "shareDocs":
      asCandidateOn(a[0]);
      return { db: onCard(d, x, a[0] as string, "candidate", "Shared joining documents from the vault.", (h) => ({ ...h, docsShared: true }), "docs") };
    case "confirmJoined": {
      const [hid, rawRef] = a as Actions["confirmJoined"];
      const h = asCompanyOn(hid); // only the company (or owner) confirms a joining
      const by = "company" as const;
      if (h.stage === "Joined") return { db: d };
      if (h.stage !== "Offer accepted" && h.joinClaim?.status !== "Submitted") deny("The offer has to be accepted, or the candidate has to report joining, first.");
      const ref = str(rawRef, 60);
      const monthly = h.joinClaim?.monthlySalary || h.offer?.monthlySalary || 0;
      const rule = x.joiningFee ?? DEFAULT_JOINING_FEE;
      const fee = joiningFeeAmount(rule, monthly);
      const feeId = x.uid("p");
      const claim: JoinClaim = {
        ...(h.joinClaim ?? { joiningDate: h.offer?.joiningDate ?? x.today, monthlySalary: monthly, designation: h.offer?.designation ?? h.role, submittedAt: x.today }),
        status: "Employer Confirmed", confirmedAt: x.today, feePaymentId: feeId,
      };
      let nd = onCard(d, x, hid, by, `Appointment letter ${ref} issued. Joining confirmed by the company. Joining fee raised. 90-day guarantee started.`, (y) => ({ ...y, appointmentRef: ref, stage: "Joined", joinClaim: claim }), "joined");
      // the job goes onto the candidate's resume as a platform-verified employment
      nd = patchCandidate(nd, h.candidateId, (c) => {
        const r = c.resume ?? { summary: "", education: [], jobs: [], certifications: [], languages: [], docs: {} };
        const from = (claim.joiningDate || x.today).slice(0, 7);
        const prevEnd = new Date(from + "-01"); prevEnd.setMonth(prevEnd.getMonth() - 1);
        const jobs = r.jobs.map((j) => (j.to ? j : { ...j, to: prevEnd.toISOString().slice(0, 7) }));
        return {
          ...c, contact: { ...c.contact, currentEmployer: h.company },
          resume: { ...r, jobs: [{ id: x.uid("j"), company: h.company, title: claim.designation || h.role, from, duties: "", verifiedBy: `Hired via platform · ref ${ref}`, docIds: {} }, ...jobs] },
        };
      });
      const has = nd.shortlist.some((s) => s.candidateId === h.candidateId && s.companyId === h.companyId);
      nd = {
        ...nd,
        shortlist: has
          ? nd.shortlist.map((s) => (s.candidateId === h.candidateId && s.companyId === h.companyId ? { ...s, status: "Hired" } : s))
          : [...nd.shortlist, { companyId: h.companyId, candidateId: h.candidateId, status: "Hired", addedAt: x.today, unlockedAt: x.today }],
      };
      const name = d.candidates.find((c) => c.id === h.candidateId)?.contact.fullName ?? h.candidateId;
      const pr = priceOf(d, x, { companyId: h.companyId }, fee, "joining");
      nd = { ...nd, payments: [{ ...pay(x, h.companyId, "Joining fee", pr.amount, `Joining fee: ${name}, ${claim.designation} (${joiningFeeLabel(rule)}, ₹${monthly}/month)`, false, 15), ...pr.extra, id: feeId }, ...nd.payments] };
      return { db: nd };
    }
    case "sendMessage": {
      const [hid, , raw] = a as Actions["sendMessage"];
      const h = hiring(hid);
      const from: "company" | "candidate" = w.me && h.candidateId === w.me.id ? "candidate" : w.co && h.companyId === w.co.id ? "company" : deny();
      const locked = h.stage === "Applied" || ((h.stage === "Not selected" || h.stage === "Withdrawn") && !h.events.some((e) => e.text.includes("unlocked")));
      const text = locked ? maskContacts(str(raw, 2000)) : str(raw, 2000);
      if (!text.trim()) return { db: d };
      return { db: onCard(d, x, hid, from, "", (y) => ({ ...y, messages: [...y.messages, { id: x.uid("c"), at: x.now, from, text }] }), "message", { text, to: from === "company" ? "candidate" : "company" }) };
    }
    case "enroll": {
      const me = needMe();
      const courseId = a[0] as CourseId;
      const course = courseById(courseId);
      if (!course || d.enrollments.some((e) => e.candidateId === me.id && e.courseId === courseId)) return { db: d };
      const pr = priceOf(d, x, { candidateId: me.id }, course.price, "course", course.price > 0 ? a[1] : undefined);
      return {
        db: {
          ...d,
          enrollments: [...d.enrollments, { candidateId: me.id, courseId, enrolledAt: x.today, done: 0 }],
          candidates: d.candidates.map((c) => (c.id === me.id ? { ...c, gaps: c.gaps.map((g) => (g.courseId === courseId && g.mode !== "completed" ? { ...g, mode: "enrolled" } : g)) } : c)),
          // Online payment is added at launch (Razorpay). Until then the fee is recorded as paid.
          payments: course.price > 0 ? [{ ...pay(x, "", "Course fee", pr.amount, `Course: ${course.title} (${me.contact.fullName})${codeNote(pr.cp)}`, true), candidateId: me.id, ...pr.extra }, ...d.payments] : d.payments,
        },
      };
    }
    case "lessonDone": {
      const me = needMe();
      const [courseId, lesson] = a as Actions["lessonDone"];
      const course = courseById(courseId) ?? deny("Course not found.");
      let en = d.enrollments.find((e) => e.candidateId === me.id && e.courseId === courseId);
      if (!en && course.price > 0) deny("Enrol in this course first.");
      if (!en) en = { candidateId: me.id, courseId, enrolledAt: x.today, done: 0 };
      // The certificate goes on the resume, so lessons can't be ticked off faster than a short video.
      const lessonIdx = typeof lesson === "number" ? lesson : undefined;
      if (en.lastDoneAt && Date.parse(x.now) - Date.parse(en.lastDoneAt) < LESSON_GAP_MS && !(lessonIdx !== undefined && doneLessonsOf(en).includes(lessonIdx)))
        deny("Please watch the lesson to the end first.");
      return { db: finishLesson(d, x, me.id, courseId, en, typeof lesson === "number" ? lesson : undefined) };
    }
    case "joinSeminar": {
      const me = needMe();
      const sm = d.seminars.find((s) => s.id === a[0]) ?? deny("Session not found.");
      const isIn = sm.registered.includes(me.id);
      if (!isIn && sessionFee(sm) > 0) deny("Register for this session first.");
      if (!isIn && sm.registered.length >= sm.seats) deny("This session is full.");
      if (!sm.link) deny("The joining link isn't added yet. Please check again shortly.");
      let nd: DbState = {
        ...d,
        seminars: d.seminars.map((s) => (s.id === sm.id ? { ...s, registered: isIn ? s.registered : [...s.registered, me.id], attended: (s.attended ?? []).includes(me.id) ? s.attended : [...(s.attended ?? []), me.id] } : s)),
      };
      nd = attendLesson(nd, x, me.id, sm);
      return { db: nd, value: sm.link };
    }
    case "updateSeminar": {
      needOwner();
      const [sid, p] = a as Actions["updateSeminar"];
      const sm = d.seminars.find((s) => s.id === sid) ?? deny("Session not found.");
      const patch: Partial<Seminar> = {};
      if (p?.link !== undefined) patch.link = meetLink(p.link);
      if (p?.recording !== undefined) patch.recording = youtubeId(str(p.recording, 300)) || undefined;
      if (p?.courseId !== undefined) patch.courseId = p.courseId && courseById(p.courseId) ? p.courseId : undefined;
      if (p?.lesson !== undefined) patch.lesson = typeof p.lesson === "number" && p.lesson >= 0 ? Math.floor(p.lesson) : undefined;
      return { db: { ...d, seminars: d.seminars.map((s) => (s.id === sm.id ? { ...s, ...patch } : s)) } };
    }
    case "setAttendance": {
      needOwner();
      const [sid, cid, on] = a as Actions["setAttendance"];
      const sm = d.seminars.find((s) => s.id === sid) ?? deny("Session not found.");
      const list = (sm.attended ?? []).filter((y) => y !== cid);
      const next = { ...sm, attended: on ? [...list, String(cid)] : list };
      let nd: DbState = { ...d, seminars: d.seminars.map((s) => (s.id === sid ? next : s)) };
      if (on) nd = attendLesson(nd, x, String(cid), next);
      return { db: nd };
    }
    case "toggleSeminar": {
      const me = needMe();
      const sm = d.seminars.find((s) => s.id === a[0]) ?? deny("Seminar not found.");
      const isIn = sm.registered.includes(me.id);
      if (!isIn && sm.registered.length >= sm.seats) deny("This seminar is full.");
      const pr = priceOf(d, x, { candidateId: me.id }, sessionFee(sm), "seminar", !isIn && sessionFee(sm) > 0 ? a[1] : undefined);
      return {
        db: {
          ...d,
          seminars: d.seminars.map((s) => (s.id === sm.id ? { ...s, registered: isIn ? s.registered.filter((y) => y !== me.id) : [...s.registered, me.id] } : s)),
          payments: !isIn && sessionFee(sm) > 0 ? [{ ...pay(x, "", "Seminar fee", pr.amount, `Seminar: ${sm.title} (${me.contact.fullName})${codeNote(pr.cp)}`, true), candidateId: me.id, ...pr.extra }, ...d.payments] : d.payments,
        },
      };
    }
    case "addSeminar": {
      needOwner();
      const s = a[0] as Actions["addSeminar"][0];
      const sm: Seminar = {
        ...s, title: str(s.title, 120), about: str(s.about, 1000), id: x.uid("sm"), registered: [], attended: [],
        link: meetLink(s.link), recording: youtubeId(str(s.recording, 300)) || undefined,
        lesson: s.courseId && typeof s.lesson === "number" && s.lesson >= 0 ? Math.floor(s.lesson) : undefined,
      };
      return { db: { ...d, seminars: [...d.seminars, sm].sort((p, q) => (p.date + p.time).localeCompare(q.date + q.time)) } };
    }
    case "sendNotice": {
      needOwner();
      const [targets, subject0, text0] = a as Actions["sendNotice"];
      const subject = str(subject0, 150).trim(), text = str(text0, 3000).trim();
      if (!subject || !text) deny("Write a subject and a message.");
      if (!Array.isArray(targets) || !targets.length) deny("Pick at least one person.");
      if (targets.length > 500) deny("Send to at most 500 people at a time.");
      const cand = new Set(targets.filter((t) => t?.kind === "candidate").map((t) => String(t.id)));
      const comp = new Set(targets.filter((t) => t?.kind === "company").map((t) => String(t.id)));
      const keep = <T,>(list: T[] | undefined, n: T) => [...(list ?? []), n].slice(-30);
      let sent = 0;
      const candidates = d.candidates.map((c) => {
        if (!cand.has(c.id)) return c;
        sent++;
        const fill = (t: string) => fillTemplate(t, "candidate", c.contact.fullName, candidateIssues(c));
        return { ...c, notices: keep(c.notices, { id: x.uid("nt"), at: x.now, subject: fill(subject), text: fill(text) }) };
      });
      const companies = d.companies.map((co) => {
        if (!comp.has(co.id)) return co;
        sent++;
        const fill = (t: string) => fillTemplate(t, "company", co.contactName || co.name, companyIssues(co, d, x.today));
        return { ...co, notices: keep(co.notices, { id: x.uid("nt"), at: x.now, subject: fill(subject), text: fill(text) }) };
      });
      return { db: { ...d, candidates, companies }, value: sent };
    }
    case "updateCompany": {
      const [cid, p] = a as Actions["updateCompany"];
      if (!w.owner && w.co?.id !== cid) deny();
      const co = d.companies.find((c) => c.id === cid) ?? deny("Company not found.");
      const patch: Partial<Company> = {};
      if (p?.name !== undefined) patch.name = str(p.name, 120).trim() || co.name;
      if (p?.city !== undefined) patch.city = str(p.city, 80);
      if (p?.address !== undefined) patch.address = str(p.address, 300);
      if (p?.gst !== undefined) patch.gst = str(p.gst, 20).toUpperCase().trim();
      if (p?.contactName !== undefined) patch.contactName = str(p.contactName, 80);
      if (patch.gst && !/^[0-9A-Z]{15}$/.test(patch.gst)) deny("GST number should be 15 letters and digits.");
      // We approved this name and GST number: after approval only the owner changes them (a GST number can still be added once).
      if (!w.owner && co.approved && ((patch.name !== undefined && patch.name !== co.name) || (patch.gst !== undefined && co.gst && patch.gst !== co.gst)))
        deny("Your company name and GST number were checked when we approved you. Write to support@careerchinta.com to change them.");
      return { db: { ...d, companies: d.companies.map((c) => (c.id === cid ? { ...c, ...patch } : c)) } };
    }
  }
  return deny("Unknown action.");
}

export const ACTION_NAMES: ActionName[] = [
  "createCandidate", "createCompany", "updateCandidate", "bookSlot", "requestVerification", "publishEvaluation", "setGapMode", "requestRetest",
  "toggleShortlist", "unlock", "buyPlan", "reportJoined", "rejectJoinClaim", "markHired", "addRequirement", "applyToJob", "acceptApplication", "declineApplication", "markPaid", "remind",
  "approveCompany", "proposeSlots", "pickSlot", "askOtherTime", "markResult", "sendOffer", "answerOffer", "shareDocs", "confirmJoined",
  "sendMessage", "enroll", "lessonDone", "toggleSeminar", "addSeminar", "sendNotice", "updateCompany",
  "joinSeminar", "updateSeminar", "setAttendance",
];

// ---------- courses ----------
/** Lessons finished in an enrollment. Older records only have a count: the first N lessons. */
export const doneLessonsOf = (e: Enrollment) => e.doneLessons ?? Array.from({ length: e.done }, (_, i) => i);

/** Mark one lesson finished; when all are finished, the course is complete and the certificate goes on the resume. */
function finishLesson(d: DbState, x: Ctx, candidateId: string, courseId: CourseId, en: Enrollment, lesson?: number): DbState {
  const course = courseById(courseId);
  const n = course.lessons.length;
  const have = doneLessonsOf(en);
  const idx = lesson ?? Array.from({ length: n }, (_, i) => i).find((i) => !have.includes(i));
  if (idx === undefined || idx < 0 || idx >= n || en.completedAt) return d;
  const doneLessons = have.includes(idx) ? have : [...have, idx].sort((p, q) => p - q);
  const finished = doneLessons.length >= n;
  const next: Enrollment = { ...en, doneLessons, done: doneLessons.length, completedAt: finished ? x.today : undefined, lastDoneAt: x.now };
  const exists = d.enrollments.some((e) => e.candidateId === candidateId && e.courseId === courseId);
  const enrollments = exists ? d.enrollments.map((e) => (e.candidateId === candidateId && e.courseId === courseId ? next : e)) : [...d.enrollments, next];
  const cert = `${BRAND} certificate: ${course.title}`;
  return {
    ...d, enrollments,
    candidates: d.candidates.map((c) => {
      if (c.id !== candidateId) return c;
      const gaps = c.gaps.map((g) => (g.courseId === courseId && g.mode !== "completed" ? { ...g, mode: finished ? ("completed" as const) : ("enrolled" as const) } : g));
      const r = c.resume;
      return { ...c, gaps, resume: finished && r && !r.certifications.includes(cert) ? { ...r, certifications: [...r.certifications, cert] } : r };
    }),
  };
}

/** Attending a live session that teaches a course lesson finishes that lesson (free course, or already enrolled). */
function attendLesson(d: DbState, x: Ctx, candidateId: string, sm: Seminar): DbState {
  if (!sm.courseId || typeof sm.lesson !== "number") return d;
  const course = courseById(sm.courseId);
  if (!course) return d;
  const en = d.enrollments.find((e) => e.candidateId === candidateId && e.courseId === sm.courseId)
    ?? (course.price > 0 ? undefined : { candidateId, courseId: sm.courseId, enrolledAt: x.today, done: 0 });
  return en ? finishLesson(d, x, candidateId, sm.courseId, en, sm.lesson) : d;
}

/** A meeting link must be a plain https address. */
function meetLink(v: unknown): string | undefined {
  const s = str(v, 500).trim();
  if (!s) return undefined;
  if (!/^https:\/\/[^\s]+$/i.test(s)) deny("The meeting link must start with https://");
  return s;
}

/** The 11-letter YouTube video id from any YouTube link (watch, youtu.be, shorts, live, embed) or the id itself. */
export function youtubeId(raw: string): string {
  const s = (raw ?? "").trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  const m = s.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|live\/|embed\/)|youtu\.be\/)([\w-]{11})/i);
  return m ? m[1] : "";
}
