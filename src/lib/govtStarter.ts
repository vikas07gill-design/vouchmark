import type { GovtJob } from "./govtJobs";

// A first set of real notices (checked 19 Dec 2026 against official sites and recruitment news),
// added once so the Govt Jobs page isn't empty on launch. They drop off on their own after closing.
type Starter = Omit<GovtJob, "id" | "createdAt" | "updatedAt" | "featured" | "draft" | "sourceUrl">;
const base = { examDate: "", details: "", notificationUrl: "" };

export const STARTER_GOVT_JOBS: Starter[] = [
  {
    ...base, title: "UP Police Constable Recruitment 2026 (Civil Police & SSF)", org: "Uttar Pradesh Police Recruitment and Promotion Board",
    category: "Defence & Police", state: "Uttar Pradesh", posts: 2954,
    qualification: "Class 12 (Intermediate) pass from a recognised board", ageLimit: "Men 18–22, women 18–25 years as on 1 Jul 2026 (relaxation for reserved categories)",
    fee: "₹500 General/EWS/OBC; ₹400 SC/ST", salary: "Pay Level 3 (₹21,700 – ₹69,100)", startDate: "2026-12-11", lastDate: "2027-01-10",
    selection: "Written exam (OMR), document check + physical standard test, physical efficiency test, medical",
    details: "2,060 Constable Civil Police (men and women) + 894 Constable Special Security Force (men only)\nOne Time Registration (OTR) on the board's site is needed first",
    applyUrl: "https://uppbpb.gov.in/", notificationUrl: "https://uppbpb.gov.in/FilesUploaded/Notice/Notice_Constable_2026eb1b9005-fc79-4111-bc25-4b935dc60727.pdf",
  },
  {
    ...base, title: "UP Police Sub Inspector (SI) & Platoon Commander Recruitment 2026", org: "Uttar Pradesh Police Recruitment and Promotion Board",
    category: "Defence & Police", state: "Uttar Pradesh", posts: 1668,
    qualification: "Bachelor's degree from a recognised university", ageLimit: "21–28 years as on 1 Jul 2026 (relaxation for reserved categories)",
    fee: "₹500 General/EWS/OBC; ₹400 SC/ST", salary: "", startDate: "2026-12-05", lastDate: "2027-01-04",
    selection: "Written exam (400 marks), document check, physical standard and efficiency tests",
    details: "SI Civil Police 115, Platoon Commander PAC / SI Armed Police 1,513, Platoon Commander / SI SSF 40\nOne Time Registration (OTR) on the board's site is needed first",
    applyUrl: "https://uppbpb.gov.in/", notificationUrl: "https://uppbpb.gov.in/FilesUploaded/Notice/1-%20Application%20Form%20Vigyapti%20Dated-04.12.20261e36f29e-6d40-44e1-afef-f0d3ddc6d69f.pdf",
  },
  {
    ...base, title: "TNPSC Combined Technical Services Exam 2026 (Non-Interview Posts-II)", org: "Tamil Nadu Public Service Commission",
    category: "State PSC", state: "Tamil Nadu", posts: 1166,
    qualification: "Depends on the post: B.E./B.Tech, B.Sc. Chemistry, B.F.Sc., or CA/CMA with a degree", ageLimit: "As per notification",
    fee: "One-time registration ₹150 + exam fee ₹100", salary: "", startDate: "2026-12-08", lastDate: "2027-01-06",
    selection: "Written exam", details: "Notification No. 14/2026; 16 posts, mostly Assistant Engineer (Electrical / Mechanical) at TNPDCL",
    applyUrl: "https://www.tnpsc.gov.in/",
  },
  {
    ...base, title: "Eastern Railway Sports Quota Recruitment 2026-27 (Level 1 to 5)", org: "Railway Recruitment Cell, Eastern Railway",
    category: "Railway", state: "West Bengal", posts: 60,
    qualification: "Level 1: 10th / ITI; Level 2–3: 12th / ITI; Level 4–5: graduate, plus sports achievements", ageLimit: "As per notification",
    fee: "As per notification", salary: "Pay Level 1 to 5", startDate: "2026-12-09", lastDate: "2027-01-08",
    selection: "Sports trial and assessment of sports achievements, education", applyUrl: "https://rrcer.org/",
  },
  {
    ...base, title: "UPSC Assistant Legislative Counsel (Indian Legal Service Grade IV)", org: "Union Public Service Commission",
    category: "UPSC", state: "All India", posts: 8,
    qualification: "Law degree plus experience as given in the notification", ageLimit: "Up to 40 years (UR/EWS), 43 (OBC), 45 (SC), relaxation as per rules",
    fee: "₹25; women, SC, ST, PwBD exempt", salary: "", startDate: "2026-12-12", lastDate: "2027-01-01",
    selection: "Recruitment test and/or interview", details: "Advertisement No. 15/2026, Legislative Department, Ministry of Law and Justice",
    applyUrl: "https://upsconline.nic.in/",
  },
  {
    ...base, title: "RBI Grade 'A' Officer (General) Recruitment 2026", org: "Reserve Bank of India",
    category: "Banking", state: "All India", posts: 40,
    qualification: "Graduation with 55% (50% SC/ST/PwBD)", ageLimit: "21–28 years as on 1 Dec 2026 (relaxation as per rules)",
    fee: "₹1,003 GEN/OBC/EWS; ₹118 SC/ST/PwBD", salary: "", startDate: "2026-12-04", lastDate: "2026-12-24",
    selection: "Phase I and Phase II online exams, interview", details: "Advertisement RBISB/DA/03/2026-27\nApply through Opportunities@RBI → Current Vacancies",
    applyUrl: "https://opportunities.rbi.org.in/",
  },
];

/** Added once on 24 Dec 2026 (after the first set was already in place). */
export const NIHFW_GOVT_JOB: Starter = {
  ...base, title: "NIHFW Accounts Officer and Accountant Recruitment 2026 (Deputation)", org: "National Institute of Health and Family Welfare, New Delhi",
  category: "Audit & Accounts", state: "Delhi", posts: 7,
  qualification: "Only for people already in government or autonomous body service, with accounts training and experience as given in the notice", ageLimit: "Up to 56 years",
  fee: "", salary: "", startDate: "2026-10-16", lastDate: "2027-01-18",
  selection: "As per notification",
  details: "Accounts Officer 2 posts, Accountant 5 posts, on deputation\nNot open to freshers or private-sector candidates\nApply on paper through your present office (proper channel); the form is in the detailed notice on the institute's site\nVacancy notice No. A-12037/3/2025-Admin-I; last date extended to 18 Jan 2027",
  applyUrl: "https://nihfw.ac.in/", notificationUrl: "https://nihfw.ac.in/upload/recruitment/6b168b3b2894fNotice%2007.12.2026.pdf",
};
