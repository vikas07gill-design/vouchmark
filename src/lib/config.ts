import type { Course, SalarySlab } from "./types";

export const BRAND = "Grammerflow";
export const DOMAIN = "grammerflow.com";
export const DAILY_INTERVIEW_CAP = 5;
export const UNLOCK_FEE = 5000;
export const PLACEMENT_FEE_PCT = 8.33; // of annual CTC, ~1 month salary
export const REPLACEMENT_DAYS = 90;

export const SALARY_SLABS: SalarySlab[] = [
  { id: "s20", min: 20000, max: 30000, label: "₹20,000 – ₹30,000 / month" },
  { id: "s30", min: 30000, max: 40000, label: "₹30,000 – ₹40,000 / month" },
  { id: "s40", min: 40000, max: 50000, label: "₹40,000 – ₹50,000 / month" },
  { id: "s50", min: 50000, max: 65000, label: "₹50,000 – ₹65,000 / month" },
];
export const slabById = (id?: string) => SALARY_SLABS.find((s) => s.id === id);

export const COURSES: Course[] = [
  { id: "gst", title: "GST Filing in Practice", hours: 8, covers: "GSTR-1, GSTR-3B, 2B matching, ITC reversals" },
  { id: "tds", title: "TDS Returns End to End", hours: 6, covers: "24Q/26Q, challans, TRACES, correction returns" },
  { id: "tally", title: "Tally Prime Workflows", hours: 6, covers: "Vouchers, GST setup, cost centres, MIS reports" },
  { id: "busy", title: "Busy Accounting Workflows", hours: 5, covers: "Masters, billing, inventory, GST reports" },
  { id: "closing", title: "Book Closing & Finalisation", hours: 10, covers: "Accruals, provisions, depreciation, trial balance to P&L" },
  { id: "recon", title: "Reconciliations Bootcamp", hours: 4, covers: "Bank, vendor, customer and GST reconciliations" },
];
export const courseById = (id: string) => COURSES.find((c) => c.id === id)!;

// Demo employer account (until real company logins exist)
export const DEMO_COMPANY = { name: "Sharma & Co. Chartered Accountants", hr: "Anita Sharma (HR)", city: "Delhi", address: "B-14, Connaught Place, New Delhi" };
