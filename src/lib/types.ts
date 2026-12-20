import type { TaxLine } from "./config";
// Core domain types. Chapters (departments) are an enum so new ones can be
// added later without changing components.
export type Chapter = "finance" | "sales" | "operations" | "hr" | "tech";

export const CHAPTERS: { id: Chapter; label: string; live: boolean }[] = [
  { id: "finance", label: "Accounting & Finance", live: true },
  { id: "sales", label: "Sales", live: true },
  { id: "operations", label: "Operations", live: true },
  { id: "hr", label: "HR & People", live: true },
  { id: "tech", label: "Technology", live: true },
];

export type Region = { country: string; currency: string; locale: string };
export const DEFAULT_REGION: Region = { country: "India", currency: "INR", locale: "en-IN" };

export type BadgeTier = "Starting" | "Mid" | "Top";
export const BADGE_TIERS: BadgeTier[] = ["Starting", "Mid", "Top"];

export type ProfileStatus = "Untested" | "Pending Review" | "Tested";

// Skills are plain text so every field (sales, IT, support, accounts...) has its own chips; see skillsForRole in roles.ts.
export type Skill = string;
/** The accounts & finance chips (kept for the accounting test and old profiles). */
export const SKILLS: Skill[] = ["Tally", "Busy", "Excel", "GST", "TDS", "Book Closing", "Reconciliation", "Entry Work"];

export type SalarySlab = { id: string; min: number; max: number; label: string };

export type ScoreKey = "technical" | "gst" | "tds" | "tally" | "busy" | "bookClosing" | "communication" | "ownership";
export const SCORE_LABELS: Record<ScoreKey, string> = {
  technical: "Accounting fundamentals",
  gst: "GST filing",
  tds: "TDS returns",
  tally: "Tally workflows",
  busy: "Busy workflows",
  bookClosing: "Book closing / finalisation",
  communication: "Communication & clarity",
  ownership: "Independent ownership",
};
/** The same 8 score slots with plain names for any job outside accounts & finance. */
export const GENERAL_SCORE_LABELS: Record<ScoreKey, string> = {
  technical: "Job knowledge",
  gst: "Hands-on task",
  tds: "Tools & software",
  tally: "Problem solving",
  busy: "Speed & accuracy",
  bookClosing: "Real work sample",
  communication: "Communication & clarity",
  ownership: "Independent ownership",
};
/** Score names for a profile: accounting names for accounts & finance roles, plain names for every other job. */
export const scoreLabels = (finance: boolean) => (finance ? SCORE_LABELS : GENERAL_SCORE_LABELS);
export type Scores = Record<ScoreKey, number>; // 1-5

export type CourseId = "gst" | "tds" | "tally" | "busy" | "closing" | "recon";
export type Course = {
  id: CourseId; title: string; hours: number; covers: string;
  price: number; // ₹, demo value
  format: "Live batch" | "Self-paced";
  trainer: string;
  lessons: string[];
};

export type GapItem = { courseId: CourseId; mode: "not-started" | "self-study" | "enrolled" | "completed" };

export type Evaluation = {
  date: string;
  evaluator: string;
  scores: Scores;
  tier: BadgeTier;
  slabId: string;
  notes: string;
};

// Private contact details. Never rendered unless the viewing employer has
// paid to unlock this profile (₹299 verified / ₹99 unverified, open 30 days).
export type Contact = { fullName: string; phone: string; email: string; currentEmployer: string; resumeFile: string;
  /** false = typed at sign-up, not confirmed by a code (missing on older profiles). */
  phoneVerified?: boolean };

export type DocKind = "photo" | "certificate" | "joining" | "relieving" | "experience" | "payslip" | "form16" | "aadhaar" | "pan" | "idproof";
export const DOC_LABELS: Record<DocKind, string> = {
  photo: "Profile photo",
  certificate: "Certificate / marksheet",
  joining: "Joining / offer letter",
  relieving: "Relieving letter",
  experience: "Experience letter",
  payslip: "Salary slip",
  form16: "Form 16",
  aadhaar: "Aadhaar card",
  pan: "PAN card",
  idproof: "Other ID (passport / voter ID / licence)",
};
/** Identity documents: always private, only our team checks them (or a company the job seeker shares one with). */
export const ID_KINDS: DocKind[] = ["aadhaar", "pan", "idproof"];
export const isIdDoc = (k: DocKind) => ID_KINDS.includes(k);
/** Letters and slips that can be attached to one job on the resume. */
export const JOB_DOC_KINDS = ["joining", "payslip", "experience", "relieving"] as const;
/** Folders on the My Documents page. */
export const DOC_FOLDERS: DocKind[] = ["joining", "payslip", "relieving", "form16", "certificate", "experience"];
export type DocShare = { companyId: string; company: string; until: string };
// File bytes live in IndexedDB (see lib/files.ts); only this metadata is in the main store.
export type DocMeta = {
  id: string;
  kind: DocKind;
  name: string;
  mime: string;
  originalBytes: number;
  storedBytes: number;
  uploadedAt: string;
  verified: boolean;
  verifiedAt?: string;
  sample?: boolean; // seeded demo document with no file
  /** Hidden even from employers who unlocked the profile, unless shared with them below. */
  private?: boolean;
  /** Shared with one company until a date (inclusive). */
  shares?: DocShare[];
};
export type Education = { id: string; degree: string; institute: string; year: string; score: string; certDocId?: string };
export type Job = {
  id: string;
  company: string;
  title: string;
  from: string; // YYYY-MM
  to?: string; // empty = current
  duties: string;
  verifiedBy?: string; // set when the hire was confirmed on the platform
  docIds: Partial<Record<"joining" | "relieving" | "experience" | "payslip", string>>;
};
export type Resume = {
  photoDocId?: string;
  summary: string;
  education: Education[];
  jobs: Job[];
  certifications: string[];
  languages: string[];
  noticePeriod?: string;
  /** One line under the name, e.g. "Finance Head | FP&A | Statutory Compliance". */
  headline?: string;
  openToRelocate?: boolean;
  /** Free skills beyond the fixed accounting list, e.g. "SAP S/4HANA", "FP&A", "IFC". */
  competencies?: string[];
  /** YYYY-MM-DD of the last change, shown to the job seeker. */
  updatedAt?: string;
  showContact?: boolean; // show phone & email on the public share link
  docs: Record<string, DocMeta>;
};

export type Candidate = {
  id: string;
  chapter: Chapter;
  role: string;
  city: string;
  experienceYears: number;
  skills: Skill[];
  expectedSalary: number; // monthly
  status: ProfileStatus;
  contact: Contact;
  slot?: { date: string; time: string };
  evaluation?: Evaluation;
  gaps: GapItem[];
  retestRequested?: boolean;
  prepDone?: string[];
  shareCode?: string; // random code for the public resume link
  resume?: Resume;
  verificationRequests: number; // employers asking us to test this profile
  /** Set by the server for employers: a salary slip was checked by our team. */
  salaryVerified?: boolean;
  /** Money offers this job seeker asked to hear about when they go live. Private: never sent to companies. */
  moneyNotify?: ("account" | "card" | "health")[];
  /** Messages from the owner (profile update requests etc.), newest last. Shown in the bell and on /messages. */
  notices?: Notice[];
  /** Job posts (requirement ids) this job seeker saved with the ♥ button. */
  savedJobs?: string[];
  createdAt: string;
};

export type ShortlistStatus = "Shortlisted" | "Unlocked" | "Hired";
export type ShortlistEntry = {
  companyId: string; candidateId: string; status: ShortlistStatus; addedAt: string; unlockedAt?: string;
  /** Last day the unlocked contact stays open (unlockedAt + 30 days). Hired stays open. */
  expiresAt?: string;
  /** What was paid for this unlock: Verified ₹299 or Unverified ₹99. */
  fee?: number;
};

export type Requirement = {
  id: string;
  companyId: string;
  company: string;
  city: string;
  role: string;
  tier: BadgeTier | "Any";
  slabId: string;
  skills: Skill[];
  openings: number;
  urgency: "Immediate" | "Within 30 days" | "Exploring";
  contactName: string;
  phone: string;
  createdAt: string;
  /** Duties and requirements, one point per line (optional). */
  details?: string;
};

export type DbState = {
  version: number;
  requirements: Requirement[];
  candidates: Candidate[];
  shortlist: ShortlistEntry[];
  hirings: Hiring[];
  companies: Company[];
  payments: Payment[];
  seminars: Seminar[];
  enrollments: Enrollment[];
  session?: Session;
  myCandidateId?: string; // the candidate "logged in" on this browser (demo)
};

// ---------- Hiring tracker ----------
export type HiringStage =
  | "Applied"
  | "Unlocked"
  | "Interview proposed"
  | "Interview confirmed"
  | "Interview done"
  | "Offer sent"
  | "Offer accepted"
  | "Joined"
  | "Not selected"
  | "Withdrawn";

export const HIRING_FLOW: HiringStage[] = [
  "Unlocked",
  "Interview proposed",
  "Interview confirmed",
  "Interview done",
  "Offer sent",
  "Offer accepted",
  "Joined",
];

export type InterviewMode = "Office" | "Video" | "Phone";
export type InterviewSlot = {
  id: string;
  round: number;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  mode: InterviewMode;
  place: string; // address, video link or phone note
  status: "proposed" | "confirmed" | "skipped";
};
export type HiringEvent = { at: string; by: "company" | "candidate" | "system"; text: string };
export type ChatMsg = { id: string; at: string; from: "company" | "candidate"; text: string };
export type EmailLog = { id: string; at: string; to: "candidate" | "company"; subject: string; body: string };
export type Offer = { monthlySalary: number; joiningDate: string; designation: string; note?: string };

export type Hiring = {
  id: string;
  candidateId: string;
  companyId: string;
  requirementId?: string;
  company: string;
  role: string;
  stage: HiringStage;
  round: number;
  slots: InterviewSlot[];
  result?: { outcome: "Selected" | "Next round" | "On hold" | "Not selected"; note: string };
  offer?: Offer;
  docsShared?: boolean;
  appointmentRef?: string;
  joinClaim?: JoinClaim;
  events: HiringEvent[];
  messages: ChatMsg[];
  emails: EmailLog[];
  createdAt: string;
  updatedAt: string;
};

/** Candidate's "I Joined" report and coupon reward. */
export type JoinStatus = "Submitted" | "Employer Confirmed" | "Fee Settled & Coupon Issued" | "Not confirmed";
export const JOIN_STEPS: JoinStatus[] = ["Submitted", "Employer Confirmed", "Fee Settled & Coupon Issued"];
export type JoinClaim = {
  status: JoinStatus;
  joiningDate: string;
  monthlySalary: number;
  designation: string;
  coupon?: "Movie" | "Food";
  /** Joining letter uploaded with the report, shared with the company. */
  letterDocId?: string;
  couponCode?: string;
  couponValue?: number;
  submittedAt: string;
  confirmedAt?: string;
  feePaymentId?: string;
  issuedAt?: string;
  note?: string;
};

// ---------- Portals, companies, money ----------
export type Role = "candidate" | "company" | "owner";
export type Session = { role: Role; id?: string };

export type Subscription = {
  plan: string; // e.g. "Trial", "Quarterly" (prices still to be decided)
  amount: number; // ₹ per period, demo value
  start: string;
  end: string;
  autoRenew: boolean;
  /** Discount code used for the latest purchase, if any. */
  coupon?: string;
};
export type Company = {
  id: string;
  name: string;
  city: string;
  address: string;
  gst: string;
  contactName: string;
  phone: string;
  /** false = typed at sign-up, not confirmed by a code. */
  phoneVerified?: boolean;
  email: string;
  approved: boolean;
  joinedAt: string;
  lastLogin?: string;
  subscription?: Subscription;
  /** Messages from the owner, newest last. */
  notices?: Notice[];
};
/** A message the owner sent to one job seeker or company (also emailed). */
export type Notice = { id: string; at: string; subject: string; text: string };
export type PaymentKind = "Subscription" | "Unlock" | "Joining fee" | "Placement fee" | "Course fee" | "Seminar fee";
export type Payment = {
  id: string;
  companyId: string; // "" when a job seeker pays
  candidateId?: string;
  kind: PaymentKind;
  amount: number;
  note: string;
  raisedAt: string;
  dueDate: string;
  paidAt?: string;
  reminders: number;
  /** Price before any discount and GST. Set when a code or GST changed it. amount is what was charged (whole rupees). */
  listPrice?: number;
  couponCode?: string;
  discount?: number;
  /** GST on this invoice, as it was on the day it was billed. Missing = no GST charged. */
  tax?: TaxLine;
  /** Paid by UPI to the owner's own UPI ID and found in the bank statement (or approved by the owner). */
  paidVia?: { method: "UPI"; utr: string; requestId: string };
};

/** Something a customer is paying for by UPI. Access opens once the money is found in the owner's bank statement. */
export type PayRequest = {
  id: string;
  /** Short code put in the UPI payment note, e.g. CC7K2M9Q. */
  ref: string;
  name: "buyPlan" | "unlock" | "acceptApplication" | "enroll" | "toggleSeminar" | "payInvoice";
  args: unknown[];
  role: "company" | "candidate";
  accountId: string;
  who: string;
  amount: number;
  description: string;
  createdAt: string;
  status: "awaiting" | "submitted" | "approved" | "rejected" | "failed";
  /** UPI reference number (UTR) the customer typed after paying. */
  utr?: string;
  submittedAt?: string;
  decidedAt?: string;
  decidedBy?: "statement" | "owner";
  note?: string;
};
export type UpiSetting = { upiId: string; payee: string; on: boolean };

// ---------- Training ----------
export type Seminar = {
  id: string;
  title: string;
  about: string;
  courseId?: CourseId;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  mins: number;
  trainer: string;
  seats: number;
  price: number; // 0 = free
  registered: string[]; // candidate ids
  /** Meeting link (Google Meet, Zoom or YouTube Live). Sent only to registered job seekers. */
  link?: string;
  /** YouTube video id of the recording, added after the session. */
  recording?: string;
  /** This session teaches lesson number N (0-based) of the linked course. */
  lesson?: number;
  /** Job seekers who pressed Join (owner can change). */
  attended?: string[];
};
export type Enrollment = {
  candidateId: string; courseId: CourseId; enrolledAt: string;
  /** Number of lessons finished. */
  done: number;
  /** Which lessons are finished (0-based). Older records only have the count, meaning the first N. */
  doneLessons?: number[];
  completedAt?: string;
  /** When the last lesson was finished (lessons can't be ticked off faster than they can be watched). */
  lastDoneAt?: string;
};
/** Owner's YouTube video id for each lesson of each course (same order as the lesson names). */
export type CourseMedia = Partial<Record<CourseId, string[]>>;
