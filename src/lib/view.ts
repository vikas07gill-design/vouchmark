// What each logged-in person is allowed to receive from the server.
import type { Candidate, Company, CourseId, CourseMedia, DbState, PayRequest, Requirement, Role, Seminar, UpiSetting } from "./types";
import { companyAccess, jobLive, unlockActive } from "./engine";
import { companyCanSeeDoc, maskNotes, maskResumeForCompany, maskResumeText, salaryVerifiedOf } from "./privacy";
import { jobOpen } from "./focus";
import { sessionFee, type JoiningFee, type MoneyOffer, type PlanCoupon, type TaxSetting } from "./config";

export type DemoAccount = { role: "candidate" | "company"; id: string; title: string; sub: string };
export type Market = Pick<Candidate, "role" | "city" | "experienceYears" | "skills" | "status"> & { evaluation?: Pick<NonNullable<Candidate["evaluation"]>, "tier" | "slabId"> };

export type View = DbState & {
  /** Sample-data mode: one-tap demo logins are on. */
  demoMode: boolean;
  demoAccounts: DemoAccount[];
  /** Anonymous numbers for the public salary page. */
  market: Market[];
  /** A verified mobile number that has no account yet (sign-up in progress). */
  pendingPhone?: string;
  pendingEmail?: string;
  /** Test interview times already taken (no names), so a job seeker can pick a free one. */
  slotsBooked: { date: string; time: string }[];
  storage: "mysql" | "file";
  /** Company joining fee rule (owner setting). */
  joiningFee: JoiningFee;
  /** Bank, card and insurance offers for job seekers. Partner links are sent to the owner only. */
  moneyOffers: MoneyOffer[];
  /** Owner only: clicks on each live offer. */
  offerClicks?: Record<string, number>;
  /** Owner only: reminder emails of the last weeks, and whether SMTP is set up. */
  emailLog?: { at: string; to: string; subject: string; sent: boolean }[];
  emailReady?: boolean;
  /** Owner only: where alerts about new jobs, sign-ups and payments are emailed. */
  alertEmails?: string[];
  /** Owner only: discount codes for the company browsing plan. */
  planCoupons?: PlanCoupon[];
  /** GST as it applies to new purchases (everyone); the full setting goes to the owner only. */
  gst?: { rate: number; company: "exclusive" | "inclusive"; candidate: "exclusive" | "inclusive" };
  taxSetting?: TaxSetting;
  smsLogin?: boolean;
  /** UPI payments are on: pay to this UPI ID; access opens once the money shows in the statement. */
  upiPay?: { upiId: string; payee: string };
  /** Owner only: the UPI setting, also when switched off. */
  upiSetting?: UpiSetting;
  /** YouTube video id for each course lesson. Paid courses' videos go only to enrolled job seekers and the owner. */
  courseMedia: CourseMedia;
  /** Courses with at least one lesson video or an upcoming live session. The rest are not shown or sold. */
  coursesReady: CourseId[];
  /** UPI payments: your own (owner: everyone's). */
  payRequests?: PayRequest[];
};

const DEMO_SEEKERS = ["vm101", "vm102", "vm104", "vm111"];
const blankContact = (name = "") => ({ fullName: name, phone: "", email: "", currentEmployer: "", resumeFile: "" });

export function marketOf(d: DbState): Market[] {
  return d.candidates
    .filter((c) => c.status === "Tested")
    .map((c) => ({ role: c.role, city: c.city, experienceYears: c.experienceYears, skills: c.skills, status: c.status, evaluation: c.evaluation && { tier: c.evaluation.tier, slabId: c.evaluation.slabId } }));
}

export function demoAccountsOf(d: DbState): DemoAccount[] {
  return [
    ...DEMO_SEEKERS.map((id) => d.candidates.find((c) => c.id === id)).filter((c): c is Candidate => !!c)
      .map((c) => ({ role: "candidate" as const, id: c.id, title: c.contact.fullName, sub: `${c.role} · ${c.city}` })),
    ...d.companies.filter((c) => ["co1", "co2", "co3", "co4"].includes(c.id))
      .map((c) => ({ role: "company" as const, id: c.id, title: c.name, sub: `${c.city}${c.approved ? "" : " · awaiting approval"}` })),
  ];
}

/** Company as a job seeker may see it: no phone, email, GST or plan. */
const publicCompany = (c: Company): Company => ({ ...c, phone: "", email: "", gst: "", address: "", subscription: undefined, lastLogin: undefined, notices: undefined });

export function scopeFor(d: DbState, s: { role?: Role; id?: string }, today: string): DbState {
  const empty: DbState = { version: d.version, requirements: [], candidates: [], shortlist: [], hirings: [], companies: [], payments: [], seminars: [], enrollments: [] };
  if (s.role === "owner") return { ...d, session: { role: "owner" } };

  if (s.role === "candidate") {
    const me = d.candidates.find((c) => c.id === s.id);
    if (!me) return empty;
    const hirings = d.hirings.filter((h) => h.candidateId === me.id);
    const coIds = new Set([...hirings.map((h) => h.companyId), ...d.requirements.map((r) => r.companyId)]);
    // Jobs only from approved employers, in the field and area we work on (plus any already applied to).
    const live = (r: Requirement) => jobLive(r, d.companies.find((c) => c.id === r.companyId), today);
    return {
      ...empty,
      session: { role: "candidate", id: me.id },
      myCandidateId: me.id,
      candidates: [me],
      requirements: d.requirements.filter((r) => (live(r) && jobOpen(r)) || hirings.some((h) => h.requirementId === r.id)).map((r) => ({ ...r, phone: "", contactName: "" })),
      hirings: hirings.map((h) => ({ ...h, emails: h.emails.filter((m) => m.to === "candidate") })),
      companies: d.companies.filter((c) => coIds.has(c.id)).map(publicCompany),
      payments: d.payments.filter((p) => p.candidateId === me.id),
      seminars: d.seminars.map((sm) => seminarFor(sm, me.id)),
      enrollments: d.enrollments.filter((e) => e.candidateId === me.id),
    };
  }

  if (s.role === "company") {
    const co = d.companies.find((c) => c.id === s.id);
    if (!co) return empty;
    const shortlist = d.shortlist.filter((x) => x.companyId === co.id);
    // The joining coupon is the job seeker's reward: the company sees its status, not the code.
    const hirings = d.hirings.filter((h) => h.companyId === co.id).map((h) => ({ ...h, emails: h.emails.filter((m) => m.to === "company"), joinClaim: h.joinClaim && { ...h.joinClaim, couponCode: undefined } }));
    // Contacts show only while an unlock is open (30 days) or after a hire.
    const unlocked = new Set(shortlist.filter((x) => unlockActive(x, today)).map((x) => x.candidateId));
    const applied = new Set(hirings.map((h) => h.candidateId));
    // Browsing the directory needs an active ₹1,000/month plan (or FREE_NOW). Without one, only people already
    // in this company's shortlist or hiring cards are sent.
    const browsing = companyAccess(co, today) === "active";
    const known = new Set([...shortlist.map((x) => x.candidateId), ...applied]);
    const candidates = d.candidates
      .filter((c) => browsing || known.has(c.id))
      .map((c): Candidate => {
        const open = unlocked.has(c.id);
        const r0 = c.resume;
        // Documents: photo, anything shared with this company, and non-private ones on an unlocked verified profile.
        const r = r0 && { ...r0, docs: Object.fromEntries(Object.entries(r0.docs).filter(([, m]) => companyCanSeeDoc(c, m, co.id, open, today)).map(([k, m]) => [k, { ...m, shares: undefined }])) };
        // No share-link code: the public resume shows the full name, which an unlock pays for.
        const base = { ...c, shareCode: undefined, salaryVerified: salaryVerifiedOf(c), slot: undefined, gaps: [], prepDone: undefined, moneyNotify: undefined, notices: undefined };
        // Unverified unlock (₹99) opens mobile and email only, not the resume (shared documents still show).
        if (open) return { ...base, resume: c.status === "Tested" ? r : r && { summary: "", education: [], jobs: [], certifications: [], languages: [], docs: r.docs, photoDocId: r.photoDocId } };
        return {
          ...base,
          contact: { ...blankContact(applied.has(c.id) ? c.contact.fullName : ""), currentEmployer: "" },
          resume: r && maskResumeForCompany({ ...r, showContact: false }, c),
          // Notes show before unlock (they are why a company unlocks), but without anything that identifies the person.
          evaluation: c.evaluation && { ...c.evaluation, notes: maskNotes(c.evaluation.notes, c) },
        };
      });
    return {
      ...empty,
      session: { role: "company", id: co.id },
      companies: [co],
      candidates,
      shortlist,
      hirings,
      requirements: d.requirements.filter((r) => r.companyId === co.id),
      payments: d.payments.filter((p) => p.companyId === co.id),
      seminars: d.seminars.map((sm) => seminarFor(sm)),
    };
  }
  // Visitors without a login can browse courses and live sessions.
  return { ...empty, seminars: d.seminars.map((sm) => seminarFor(sm)) };
}

/** A live session as a job seeker or visitor sees it: other people's names hidden, meeting link only once registered. */
function seminarFor(sm: Seminar, meId?: string): Seminar {
  const isIn = !!meId && sm.registered.includes(meId);
  return {
    ...sm,
    price: sessionFee(sm),
    registered: sm.registered.map((r) => (r === meId ? r : "-")),
    attended: (sm.attended ?? []).filter((r) => r === meId),
    link: isIn ? sm.link : sm.link ? "hidden" : undefined,
    // A paid session's recording is for the people who registered.
    recording: sessionFee(sm) === 0 || isIn ? sm.recording : undefined,
  };
}

/** The public resume behind a share link: no contact details, no documents. */
export function publicResume(d: DbState, code: string): Candidate | undefined {
  const c = d.candidates.find((x) => !!x.shareCode && x.shareCode === code);
  if (!c) return undefined;
  const r = c.resume;
  return {
    ...c,
    contact: { ...blankContact(c.contact.fullName), currentEmployer: c.contact.currentEmployer },
    slot: undefined, prepDone: undefined, gaps: [], verificationRequests: 0, retestRequested: false, moneyNotify: undefined, notices: undefined,
    // The share link never shows observation notes, so they are not sent either.
    evaluation: c.evaluation && { ...c.evaluation, notes: "" },
    resume: r && maskResumeText({ ...r, showContact: false, docs: Object.fromEntries(Object.entries(r.docs).filter(([k]) => k === r.photoDocId)) }),
  };
}
