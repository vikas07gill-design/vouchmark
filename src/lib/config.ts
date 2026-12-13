import type { Course, SalarySlab } from "./types";

// Working name for testing. Change these two lines to rebrand the whole site.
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

// Prices are demo values until pricing is decided.
export const COURSES: Course[] = [
  { id: "gst", title: "GST Filing in Practice", hours: 8, covers: "GSTR-1, GSTR-3B, 2B matching, ITC reversals", price: 999, format: "Live batch", trainer: "CA Ritu Mehra",
    lessons: ["GST basics and registration", "GSTR-1: outward supplies", "GSTR-3B and payment", "GSTR-2B matching and ITC", "ITC reversals and notices", "Practice: one month end to end"] },
  { id: "tds", title: "TDS Returns End to End", hours: 6, covers: "24Q/26Q, challans, TRACES, correction returns", price: 799, format: "Live batch", trainer: "CA Sandeep Rao",
    lessons: ["Sections and rates you use daily", "Deduction and challan payment", "24Q and 26Q returns", "TRACES and Form 16/16A", "Correction returns"] },
  { id: "tally", title: "Tally Prime Workflows", hours: 6, covers: "Vouchers, GST setup, cost centres, MIS reports", price: 0, format: "Self-paced", trainer: "Grammerflow team",
    lessons: ["Company setup and masters", "Vouchers that matter", "GST in Tally", "Cost centres and MIS", "Year-end in Tally"] },
  { id: "busy", title: "Busy Accounting Workflows", hours: 5, covers: "Masters, billing, inventory, GST reports", price: 0, format: "Self-paced", trainer: "Grammerflow team",
    lessons: ["Masters and billing", "Inventory basics", "GST reports in Busy", "Practice set"] },
  { id: "closing", title: "Book Closing & Finalisation", hours: 10, covers: "Accruals, provisions, depreciation, trial balance to P&L", price: 1499, format: "Live batch", trainer: "CA Ritu Mehra",
    lessons: ["Month-end checklist", "Accruals and provisions", "Depreciation schedules", "Trial balance review", "From TB to P&L and balance sheet", "Audit-ready file"] },
  { id: "recon", title: "Reconciliations Bootcamp", hours: 4, covers: "Bank, vendor, customer and GST reconciliations", price: 499, format: "Self-paced", trainer: "CA Sandeep Rao",
    lessons: ["Bank reconciliation", "Vendor and customer ledgers", "GST reconciliation", "Practice set"] },
];
export const courseById = (id: string) => COURSES.find((c) => c.id === id)!;

export const OWNER = { name: "Owner", title: "Grammerflow admin" };
