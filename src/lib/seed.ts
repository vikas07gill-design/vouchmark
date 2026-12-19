import type { Candidate, Company, DbState, DocKind, DocMeta, Enrollment, Hiring, Payment, Resume, Scores, Seminar } from "./types";
import { mailsFor } from "./hiring";
import { BRAND } from "./config";

const sd = (id: string, kind: DocKind, verified = true): DocMeta => ({ id, kind, name: `${kind}.pdf`, mime: "application/pdf", originalBytes: 1800000, storedBytes: 240000, uploadedAt: "2026-11-20", verified, sample: true });
const resume = (r: Omit<Resume, "docs">, docs: DocMeta[]): Resume => ({ ...r, docs: Object.fromEntries(docs.map((d) => [d.id, d])) });

const s = (t: number, g: number, d: number, ta: number, b: number, bc: number, c: number, o: number): Scores => ({
  technical: t, gst: g, tds: d, tally: ta, busy: b, bookClosing: bc, communication: c, ownership: o,
});

const base = { chapter: "finance" as const, verificationRequests: 0, gaps: [] };

export const SEED_CANDIDATES: Candidate[] = [
  { ...base, id: "vm101", role: "Senior Accountant", city: "Gurugram", experienceYears: 6, skills: ["Tally", "Excel", "GST", "TDS", "Book Closing", "Reconciliation"], expectedSalary: 48000, status: "Tested",
    contact: { fullName: "Neha Arora", phone: "+91 98110 23456", email: "neha.arora@example.in", currentEmployer: "Kapoor & Associates (CA firm)", resumeFile: "neha-arora-cv.pdf" },
    resume: resume({
      summary: "Senior accountant with 6 years at a CA firm handling GST, TDS and year-end finalisation for SME clients in manufacturing and trading.",
      education: [{ id: "e1", degree: "B.Com (Hons)", institute: "Delhi University", year: "2018", score: "68%", certDocId: "d1" }, { id: "e2", degree: "CA Intermediate (Group I)", institute: "ICAI", year: "2020", score: "Pass", certDocId: "d2" }],
      jobs: [
        { id: "j1", company: "Kapoor & Associates (CA firm)", title: "Senior Accountant", from: "2022-04", to: "", duties: "GST and TDS compliance for 25 clients. Year-end finalisation and audit support for 3 SMEs.", docIds: { joining: "d3", payslip: "d4" } },
        { id: "j2", company: "Arora Trading Co.", title: "Accountant", from: "2019-06", to: "2022-03", duties: "Tally entries, bank reconciliation, monthly GSTR-1/3B.", docIds: { joining: "d5", relieving: "d6", experience: "d7" } },
      ],
      certifications: ["Tally Prime Certified", "GST Practitioner course"], languages: ["Hindi", "English"], noticePeriod: "30 days", showContact: true,
    }, [sd("d1", "certificate"), sd("d2", "certificate"), sd("d3", "joining"), sd("d4", "payslip", false), sd("d5", "joining"), sd("d6", "relieving"), sd("d7", "experience")]),
    evaluation: { date: "2026-11-28", evaluator: "R. Mehta", scores: s(5, 5, 4, 5, 3, 5, 4, 5), tier: "Top", slabId: "s40", notes: "Closed FY25 books for 3 SME clients on her own. Walked through GSTR-2B vs books mismatch and ITC reversal without prompting. Clear communicator, ready to own the finance desk of a ₹20–50 Cr company." }, createdAt: "2026-11-20" },
  { ...base, id: "vm102", role: "Accountant", city: "Delhi", experienceYears: 4, skills: ["Tally", "Busy", "GST", "TDS", "Reconciliation", "Entry Work"], expectedSalary: 42000, status: "Tested",
    contact: { fullName: "Rohit Sharma", phone: "+91 98731 55120", email: "rohit.s@example.in", currentEmployer: "Shree Balaji Traders", resumeFile: "rohit-sharma-cv.pdf" },
    resume: resume({
      summary: "Accountant with 4 years in trading businesses. Strong in Busy, monthly GST and TDS.",
      education: [{ id: "e1", degree: "B.Com", institute: "IGNOU", year: "2020", score: "61%", certDocId: "r1" }],
      jobs: [{ id: "j1", company: "Shree Balaji Traders", title: "Accountant", from: "2021-01", to: "", duties: "Busy billing and inventory, GSTR-1/3B, TDS 26Q, vendor reconciliations.", docIds: { joining: "r2" } }],
      certifications: ["Busy Accounting Certified"], languages: ["Hindi", "English", "Punjabi"], noticePeriod: "Immediate joiner", showContact: true,
    }, [sd("r1", "certificate"), sd("r2", "joining", false)]),
    evaluation: { date: "2026-11-30", evaluator: "R. Mehta", scores: s(4, 4, 4, 4, 5, 3, 4, 3), tier: "Mid", slabId: "s40", notes: "Strong in Busy and monthly GST/TDS cycle. Has supported year-end closing but not led it. Recommended closing module to move to Top." },
    gaps: [{ courseId: "closing", mode: "enrolled" }], createdAt: "2026-11-22" },
  { ...base, id: "vm103", role: "Accounts Executive", city: "Noida", experienceYears: 2, skills: ["Tally", "Excel", "GST", "Entry Work"], expectedSalary: 26000, status: "Tested",
    contact: { fullName: "Pooja Verma", phone: "+91 99580 11223", email: "pooja.v@example.in", currentEmployer: "Metro Auto Parts", resumeFile: "pooja-verma-cv.pdf" },
    evaluation: { date: "2026-12-02", evaluator: "S. Iyer", scores: s(3, 3, 2, 4, 1, 2, 4, 3), tier: "Starting", slabId: "s20", notes: "Accurate voucher entry and GSTR-1 prep. TDS and reconciliation exposure is limited. Good attitude, picks up quickly." },
    gaps: [{ courseId: "tds", mode: "self-study" }, { courseId: "recon", mode: "not-started" }], createdAt: "2026-11-25" },
  { ...base, id: "vm104", role: "Senior Accountant", city: "Mumbai", experienceYears: 8, skills: ["Tally", "Excel", "GST", "TDS", "Book Closing", "Reconciliation"], expectedSalary: 55000, status: "Tested",
    contact: { fullName: "Imran Shaikh", phone: "+91 98200 44781", email: "imran.shaikh@example.in", currentEmployer: "Coastal Logistics Pvt Ltd", resumeFile: "imran-shaikh-cv.pdf" },
    evaluation: { date: "2026-11-26", evaluator: "S. Iyer", scores: s(5, 5, 5, 5, 2, 5, 5, 5), tier: "Top", slabId: "s50", notes: "Handles statutory audit support and finalisation end to end. Explained TDS correction returns and 26AS matching clearly. Busy exposure is minimal." }, createdAt: "2026-11-18" },
  { ...base, id: "vm105", role: "Accountant", city: "Jaipur", experienceYears: 3, skills: ["Busy", "Excel", "GST", "TDS", "Entry Work"], expectedSalary: 32000, status: "Tested",
    contact: { fullName: "Ankit Jain", phone: "+91 94140 77812", email: "ankit.jain@example.in", currentEmployer: "Jain Textiles", resumeFile: "ankit-jain-cv.pdf" },
    evaluation: { date: "2026-12-03", evaluator: "R. Mehta", scores: s(4, 4, 3, 2, 5, 2, 3, 3), tier: "Mid", slabId: "s30", notes: "Very fluent in Busy for billing and inventory. GST returns done monthly. Needs Tally and closing practice for wider fit." },
    gaps: [{ courseId: "tally", mode: "not-started" }, { courseId: "closing", mode: "not-started" }], createdAt: "2026-11-27" },
  { ...base, id: "vm106", role: "Accountant", city: "Pune", experienceYears: 5, skills: ["Tally", "Excel", "GST", "TDS", "Reconciliation", "Book Closing"], expectedSalary: 45000, status: "Tested",
    contact: { fullName: "Sneha Kulkarni", phone: "+91 98902 33019", email: "sneha.k@example.in", currentEmployer: "Deshpande & Co. (CA firm)", resumeFile: "sneha-kulkarni-cv.pdf" },
    evaluation: { date: "2026-12-05", evaluator: "S. Iyer", scores: s(4, 5, 4, 5, 2, 4, 4, 4), tier: "Top", slabId: "s40", notes: "Manages GST for 12 clients at a CA firm, independently prepares monthly MIS and quarter-end closing. Strong fit for ₹40–50k mid-level roles." }, createdAt: "2026-11-29" },
  { ...base, id: "vm107", role: "Accountant", city: "Ahmedabad", experienceYears: 4, skills: ["Tally", "GST", "TDS", "Reconciliation"], expectedSalary: 40000, status: "Tested",
    contact: { fullName: "Karan Patel", phone: "+91 97250 66431", email: "karan.p@example.in", currentEmployer: "Patel Pharma Distributors", resumeFile: "karan-patel-cv.pdf" },
    evaluation: { date: "2026-12-06", evaluator: "R. Mehta", scores: s(4, 4, 4, 4, 2, 3, 3, 4), tier: "Mid", slabId: "s40", notes: "Reliable on monthly compliance and vendor reconciliations. Communication is adequate. Closing exposure is assisted, not owned." }, createdAt: "2026-12-01" },
  // Pending review: interview booked, not yet scored
  { ...base, id: "vm108", role: "Accountant", city: "Chandigarh", experienceYears: 5, skills: ["Tally", "Busy", "GST", "TDS", "Book Closing"], expectedSalary: 46000, status: "Pending Review",
    contact: { fullName: "Gurpreet Singh", phone: "+91 98140 90876", email: "gurpreet.s@example.in", currentEmployer: "Punjab Agro Foods", resumeFile: "gurpreet-singh-cv.pdf" },
    slot: { date: "2026-12-14", time: "11:00" }, verificationRequests: 2, createdAt: "2026-12-08" },
  { ...base, id: "vm109", role: "Senior Accountant", city: "Bengaluru", experienceYears: 7, skills: ["Tally", "Excel", "GST", "TDS", "Book Closing", "Reconciliation"], expectedSalary: 50000, status: "Pending Review",
    contact: { fullName: "Divya Reddy", phone: "+91 99000 12874", email: "divya.r@example.in", currentEmployer: "Sai Infra Projects", resumeFile: "divya-reddy-cv.pdf" },
    slot: { date: "2026-12-14", time: "15:00" }, createdAt: "2026-12-09" },
  // Untested listings
  { ...base, id: "vm110", role: "Sales Executive", city: "Lucknow", experienceYears: 3, skills: ["Field sales", "Lead generation", "Negotiation", "CRM"], expectedSalary: 30000, status: "Untested",
    contact: { fullName: "Amit Srivastava", phone: "+91 94150 33671", email: "amit.sri@example.in", currentEmployer: "Awadh Hardware", resumeFile: "amit-cv.pdf" }, verificationRequests: 1, createdAt: "2026-12-07" },
  { ...base, id: "vm111", role: "Accountant", city: "Hyderabad", experienceYears: 5, skills: ["Tally", "Busy", "GST", "TDS", "Reconciliation", "Book Closing"], expectedSalary: 45000, status: "Untested",
    contact: { fullName: "Mohammed Faizan", phone: "+91 98490 22145", email: "faizan.m@example.in", currentEmployer: "Deccan Electricals", resumeFile: "faizan-cv.pdf" }, createdAt: "2026-12-10" },
  { ...base, id: "vm112", role: "Customer Support Executive", city: "Kolkata", experienceYears: 1, skills: ["Voice process", "English communication", "Hindi communication", "CRM"], expectedSalary: 20000, status: "Untested",
    contact: { fullName: "Riya Das", phone: "+91 98300 44512", email: "riya.das@example.in", currentEmployer: "Das Printers", resumeFile: "riya-cv.pdf" }, createdAt: "2026-12-10" },
  { ...base, id: "vm113", role: "Senior Accountant", city: "Indore", experienceYears: 9, skills: ["Tally", "Busy", "Excel", "GST", "TDS", "Book Closing", "Reconciliation"], expectedSalary: 52000, status: "Untested",
    contact: { fullName: "Vikram Joshi", phone: "+91 94250 66780", email: "vikram.j@example.in", currentEmployer: "Malwa Steel", resumeFile: "vikram-cv.pdf" }, verificationRequests: 3, createdAt: "2026-12-11" },
  { ...base, id: "vm114", role: "Software Developer", city: "Gurugram", experienceYears: 4, skills: ["JavaScript", "React", "Node.js", "SQL"], expectedSalary: 40000, status: "Untested",
    contact: { fullName: "Simran Kaur", phone: "+91 98100 55432", email: "simran.k@example.in", currentEmployer: "NextGen Retail", resumeFile: "simran-cv.pdf" }, createdAt: "2026-12-11" },
];

export const SEED_COMPANIES: Company[] = [
  { id: "co1", name: "Sharma & Co. Chartered Accountants", city: "Delhi", address: "B-14, Connaught Place, New Delhi", gst: "07AABFS1234K1Z5", contactName: "Anita Sharma (HR)", phone: "+91 98100 00000", email: "hr@sharmaco.example.in", approved: true, joinedAt: "2026-11-02", lastLogin: "2026-12-12",
    subscription: { plan: "Browsing plan", amount: 1000, start: "2026-12-01", end: "2026-12-30", autoRenew: false } },
  { id: "co2", name: "Northline Logistics", city: "Gurugram", address: "Plot 44, Sector 18, Gurugram", gst: "06AAGCN5678L1Z2", contactName: "P. Nair (Finance Head)", phone: "+91 98100 00001", email: "finance@northline.example.in", approved: true, joinedAt: "2026-09-20", lastLogin: "2026-12-11",
    subscription: { plan: "Browsing plan", amount: 1000, start: "2026-11-20", end: "2026-12-19", autoRenew: false } },
  { id: "co3", name: "Kiran Retail Pvt Ltd", city: "Pune", address: "FC Road, Shivajinagar, Pune", gst: "27AAHCK9012M1Z8", contactName: "K. Joshi (HR)", phone: "+91 98100 00002", email: "hr@kiranretail.example.in", approved: true, joinedAt: "2026-12-05", lastLogin: "2026-12-12",
    subscription: { plan: "Browsing plan", amount: 1000, start: "2026-11-11", end: "2026-12-10", autoRenew: false } },
  { id: "co4", name: "Bharat Busy Traders", city: "Jaipur", address: "MI Road, Jaipur", gst: "08AAJFB3456N1Z1", contactName: "M. Agarwal (Owner)", phone: "+91 98100 00003", email: "accounts@bharatbusy.example.in", approved: false, joinedAt: "2026-12-12" },
];

export const SEED_PAYMENTS: Payment[] = [
  { id: "p1", companyId: "co1", kind: "Subscription", amount: 1000, note: "Browsing plan, 30 days (to 2026-12-30)", raisedAt: "2026-12-01", dueDate: "2026-12-01", paidAt: "2026-12-01", reminders: 0 },
  { id: "p2", companyId: "co1", kind: "Unlock", amount: 299, note: "Unlock (Verified, 30 days): Neha Arora (VM101)", raisedAt: "2026-12-11", dueDate: "2026-12-11", paidAt: "2026-12-11", reminders: 0 },
  { id: "p3", companyId: "co1", kind: "Unlock", amount: 299, note: "Unlock (Verified, 30 days): Rohit Sharma (VM102)", raisedAt: "2026-12-12", dueDate: "2026-12-12", paidAt: "2026-12-12", reminders: 0 },
  { id: "p4", companyId: "co2", kind: "Subscription", amount: 1000, note: "Browsing plan, 30 days (to 2026-12-19)", raisedAt: "2026-11-20", dueDate: "2026-11-20", paidAt: "2026-11-20", reminders: 0 },
  { id: "p5", companyId: "co2", kind: "Placement fee", amount: 39980, note: "Placement: Senior Accountant hired 2026-11-10 (₹4.8L CTC × 8.33%)", raisedAt: "2026-11-10", dueDate: "2026-11-25", reminders: 2 },
  { id: "p7", companyId: "", candidateId: "vm102", kind: "Course fee", amount: 1499, note: "Course: Book Closing & Finalisation (Rohit Sharma)", raisedAt: "2026-12-02", dueDate: "2026-12-02", paidAt: "2026-12-02", reminders: 0 },
  { id: "p8", companyId: "", candidateId: "vm102", kind: "Seminar fee", amount: 299, note: "Seminar: Year-end closing masterclass (Rohit Sharma)", raisedAt: "2026-12-10", dueDate: "2026-12-10", paidAt: "2026-12-10", reminders: 0 },
  { id: "p6", companyId: "co2", kind: "Subscription", amount: 1000, note: "Renewal: browsing plan Dec–Jan", raisedAt: "2026-12-12", dueDate: "2026-12-19", reminders: 0 },
];

export const SEED_SEMINARS: Seminar[] = [
  { id: "sm1", title: "GST changes this quarter: what accountants must do", about: "New return rules, e-invoicing limits and common notices, with live Q&A.", courseId: "gst", date: "2026-12-16", time: "19:00", mins: 60, trainer: "CA Ritu Mehra", seats: 200, price: 0, registered: ["vm101", "vm103", "vm105", "vm110", "vm112"] },
  { id: "sm2", title: "Crack the skill interview", about: "What evaluators look for in the live test for your job, with a mock round.", date: "2026-12-18", time: "18:30", mins: 90, trainer: `${BRAND} evaluation team`, seats: 100, price: 0, registered: ["vm110", "vm111", "vm113", "vm114"] },
  { id: "sm3", title: "Year-end closing masterclass", about: "Hands-on session: accruals, provisions and TB to final accounts on a sample company.", courseId: "closing", date: "2026-12-21", time: "11:00", mins: 120, trainer: "CA Ritu Mehra", seats: 50, price: 299, registered: ["vm102"] },
  { id: "sm4", title: "TDS returns live workshop", about: "File a 26Q start to finish, fix a default notice and do a correction return.", courseId: "tds", date: "2026-12-27", time: "11:00", mins: 90, trainer: "CA Sandeep Rao", seats: 50, price: 199, registered: [] },
];

export const SEED_ENROLLMENTS: Enrollment[] = [
  { candidateId: "vm102", courseId: "closing", enrolledAt: "2026-12-02", done: 2 },
];

function seedHirings(): Hiring[] {
  const neha = SEED_CANDIDATES.find((c) => c.id === "vm101")!;
  const rohit = SEED_CANDIDATES.find((c) => c.id === "vm102")!;
  const h1: Hiring = {
    id: "h-neha", candidateId: "vm101", companyId: "co1", requirementId: "rq1", company: SEED_COMPANIES[0].name, role: neha.role, stage: "Interview confirmed", round: 1,
    slots: [
      { id: "s1", round: 1, date: "2026-12-16", time: "11:00", mode: "Office", place: SEED_COMPANIES[0].address, status: "confirmed" },
      { id: "s2", round: 1, date: "2026-12-17", time: "15:00", mode: "Office", place: SEED_COMPANIES[0].address, status: "skipped" },
    ],
    events: [
      { at: "2026-12-11T05:10:00Z", by: "company", text: "Contact unlocked. Hiring card opened." },
      { at: "2026-12-11T05:20:00Z", by: "company", text: "Proposed 2 interview slots." },
      { at: "2026-12-11T09:02:00Z", by: "candidate", text: "Picked an interview slot. Calendar invites sent to both sides." },
    ],
    messages: [
      { id: "c1", at: "2026-12-11T05:22:00Z", from: "company", text: "Hi Neha, please bring your GST return working for one client if possible." },
      { id: "c2", at: "2026-12-11T09:05:00Z", from: "candidate", text: "Sure, I will bring a sample GSTR-3B working. Is there parking near the office?" },
      { id: "c3", at: "2026-12-11T09:30:00Z", from: "company", text: "Yes, use the Palika Bazaar parking. Ask for Anita at reception." },
    ],
    emails: [], createdAt: "2026-12-11T05:10:00Z", updatedAt: "2026-12-11T09:30:00Z",
  };
  h1.emails = [
    ...mailsFor("unlocked", h1, neha).map((m, i) => ({ ...m, id: `e1${i}`, at: "2026-12-11T05:10:00Z" })),
    ...mailsFor("confirmed", h1, neha).map((m, i) => ({ ...m, id: `e2${i}`, at: "2026-12-11T09:02:00Z" })),
  ];
  const h2: Hiring = {
    id: "h-rohit", candidateId: "vm102", companyId: "co1", requirementId: "rq1", company: SEED_COMPANIES[0].name, role: rohit.role, stage: "Interview proposed", round: 1,
    slots: [
      { id: "s3", round: 1, date: "2026-12-18", time: "10:30", mode: "Video", place: "Google Meet link sent after confirmation", status: "proposed" },
      { id: "s4", round: 1, date: "2026-12-18", time: "16:00", mode: "Video", place: "Google Meet link sent after confirmation", status: "proposed" },
      { id: "s5", round: 1, date: "2026-12-19", time: "12:00", mode: "Office", place: SEED_COMPANIES[0].address, status: "proposed" },
    ],
    events: [
      { at: "2026-12-12T06:00:00Z", by: "company", text: "Contact unlocked. Hiring card opened." },
      { at: "2026-12-12T06:15:00Z", by: "company", text: "Proposed 3 interview slots." },
    ],
    messages: [],
    emails: [], createdAt: "2026-12-12T06:00:00Z", updatedAt: "2026-12-12T06:15:00Z",
  };
  h2.emails = [
    ...mailsFor("unlocked", h2, rohit).map((m, i) => ({ ...m, id: `e3${i}`, at: "2026-12-12T06:00:00Z" })),
    ...mailsFor("slots", h2, rohit).map((m, i) => ({ ...m, id: `e4${i}`, at: "2026-12-12T06:15:00Z" })),
  ];
  const imran = SEED_CANDIDATES.find((c) => c.id === "vm104")!;
  const h3: Hiring = {
    id: "h-app1", candidateId: "vm104", companyId: "co2", requirementId: "rq2", company: SEED_COMPANIES[1].name, role: "Senior Accountant", stage: "Applied", round: 1, slots: [],
    events: [{ at: "2026-12-12T11:40:00Z", by: "candidate", text: "Applied to the job post: Senior Accountant, Gurugram." }],
    messages: [{ id: "c9", at: "2026-12-12T11:41:00Z", from: "candidate", text: "I close books for 3 group companies every month and can join in 30 days." }],
    emails: [], createdAt: "2026-12-12T11:40:00Z", updatedAt: "2026-12-12T11:41:00Z",
  };
  h3.emails = mailsFor("applied", h3, imran).map((m, i) => ({ ...m, id: `e5${i}`, at: "2026-12-12T11:40:00Z" }));
  return [h1, h2, h3];
}

// Fixed random-looking link codes for sample profiles
const CODES = ["k7p2xq9a", "m3v8tr1z", "b9w4ne6h", "q2j7ls5c", "x5d1fk8u", "h8r3yv2m", "t6c9gp4w", "n1z5qa7e", "f4k8bx3s", "w7m2hd9r", "p3y6uc1k", "e9g4tn5v", "r2b7jw8f", "u5h1mz6q"];
SEED_CANDIDATES.forEach((c, i) => { c.shareCode = CODES[i % CODES.length]; });

export const SEED_STATE: DbState = {
  version: 9,
  requirements: [
    { id: "rq1", companyId: "co1", company: "Sharma & Co. Chartered Accountants", city: "Delhi", role: "Accountant", tier: "Mid", slabId: "s40", skills: ["Tally", "GST", "TDS"], openings: 2, urgency: "Immediate", contactName: "A. Sharma", phone: "+91 98100 00000", createdAt: "2026-12-10" },
    { id: "rq2", companyId: "co2", company: "Northline Logistics", city: "Gurugram", role: "Senior Accountant", tier: "Top", slabId: "s40", skills: ["Tally", "GST", "TDS", "Book Closing"], openings: 1, urgency: "Within 30 days", contactName: "P. Nair", phone: "+91 98100 00001", createdAt: "2026-12-11" },
    { id: "rq3", companyId: "co3", company: "Kiran Retail Pvt Ltd", city: "Pune", role: "Sales Associate", tier: "Starting", slabId: "s20", skills: ["Customer service", "Billing / POS"], openings: 3, urgency: "Immediate", contactName: "K. Joshi", phone: "+91 98100 00002", createdAt: "2026-12-12" },
    { id: "rq4", companyId: "co4", company: "Bharat Busy Traders", city: "Jaipur", role: "Telecaller", tier: "Any", slabId: "s20", skills: ["Voice process", "Hindi communication"], openings: 1, urgency: "Exploring", contactName: "M. Agarwal", phone: "+91 98100 00003", createdAt: "2026-12-12" },
  ],
  candidates: SEED_CANDIDATES,
  shortlist: [
    { companyId: "co1", candidateId: "vm101", status: "Unlocked", addedAt: "2026-12-10", unlockedAt: "2026-12-11", expiresAt: "2027-01-09", fee: 299 },
    { companyId: "co1", candidateId: "vm102", status: "Unlocked", addedAt: "2026-12-11", unlockedAt: "2026-12-12", expiresAt: "2027-01-10", fee: 299 },
    { companyId: "co1", candidateId: "vm106", status: "Shortlisted", addedAt: "2026-12-10" },
  ],
  hirings: seedHirings(),
  companies: SEED_COMPANIES,
  payments: SEED_PAYMENTS,
  seminars: SEED_SEMINARS,
  enrollments: SEED_ENROLLMENTS,
};
