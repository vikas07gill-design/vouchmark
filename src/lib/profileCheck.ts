// Profile health check for the owner: what is missing or needs attention on each
// job seeker and company profile, and the words used to ask them to fix it.
import type { Candidate, Company, DbState } from "./types";
import { companyAccess, overdueDays } from "./engine";
import { BRAND, DOMAIN } from "./config";

export type Issue = {
  key: string;
  /** Short label for the owner's table. */
  label: string;
  /** Line used in the message to the person. Empty = owner-only flag, not sent. */
  ask: string;
};

const daysBetween = (from: string, to: string) => Math.round((Date.parse(to.slice(0, 10)) - Date.parse(from.slice(0, 10))) / 86400000);

export function candidateIssues(c: Candidate): Issue[] {
  const r = c.resume;
  const docs = Object.values(r?.docs ?? {});
  const out: Issue[] = [];
  const add = (key: string, label: string, ask: string) => out.push({ key, label, ask });
  if (!r?.photoDocId) add("photo", "No photo", "Add a clear profile photo");
  if (!r?.summary?.trim()) add("summary", "No summary", "Write a 2-3 line summary of your work");
  if (!r?.jobs?.length && c.experienceYears > 0) add("jobs", "No work history", "Add your work history (company, role, dates)");
  if (!r?.education?.length) add("education", "No education", "Add your education");
  if (!c.skills.length) add("skills", "No skills", "Pick your skills (Tally, GST, TDS...)");
  if (!c.expectedSalary) add("salary", "No expected salary", "Set your expected monthly salary");
  if (!c.contact.email) add("email", "No email", "Add your email address");
  if (!c.city.trim()) add("city", "No city", "Add your city");
  if (c.status === "Untested" && !c.slot) add("test", "Skill interview not booked", "Book your free skill interview to get a verified badge");
  if (c.experienceYears > 0 && !docs.some((m) => m.kind === "payslip")) add("payslip", "No salary slip", "Upload a recent salary slip (stays private) to get a Payslip verified tick");
  if (c.experienceYears > 0 && !docs.some((m) => m.kind === "relieving" || m.kind === "experience" || m.kind === "joining")) add("letters", "No job letters", "Upload a joining, relieving or experience letter");
  const toCheck = docs.filter((m) => !m.verified && !m.sample && m.kind !== "photo").length;
  if (toCheck) add("verify", `${toCheck} document${toCheck > 1 ? "s" : ""} to check`, "");
  return out;
}

export function companyIssues(co: Company, d: Pick<DbState, "requirements" | "payments">, today: string): Issue[] {
  const out: Issue[] = [];
  const add = (key: string, label: string, ask: string) => out.push({ key, label, ask });
  if (!co.approved) add("approval", "Awaiting approval", "");
  if (!co.gst.trim()) add("gst", "No GST number", "Add your GST number (needed on invoices)");
  if (!co.address.trim()) add("address", "No address", "Add your office address");
  if (!co.contactName.trim()) add("contact", "No contact person", "Add a contact person's name");
  if (!co.email.trim()) add("email", "No email", "Add an email address");
  const access = companyAccess(co, today);
  if (co.approved && access === "none") add("plan", "No browsing plan", "Start the browsing plan to see all verified accountants");
  if (access === "expired") add("expired", "Plan expired", "Renew your browsing plan to keep browsing and unlocking");
  if (co.approved && !d.requirements.some((r) => r.companyId === co.id)) add("jobs", "No job posted", "Post your opening so matching accountants can apply");
  const late = overdueDays(d as DbState, co.id, today);
  if (late > 0) add("overdue", `Invoice ${late} days overdue`, "Settle your overdue invoice on the Billing page");
  if (co.lastLogin && daysBetween(co.lastLogin, today) > 30) add("inactive", `Not seen for ${daysBetween(co.lastLogin, today)} days`, "");
  return out;
}

/** Share of the person-fixable checks that pass, 0-100. */
export function completeness(issues: Issue[], total: number) {
  const missing = issues.filter((i) => i.ask).length;
  return Math.max(0, Math.round(((total - missing) / total) * 100));
}
export const CANDIDATE_CHECKS = 11;
export const COMPANY_CHECKS = 8;

export type Target = { kind: "candidate" | "company"; id: string };

/** Where each kind of person updates their profile. */
export const updateLink = (kind: Target["kind"]) => `https://${DOMAIN}${kind === "candidate" ? "/candidate/resume" : "/employer/billing-and-unlocks"}`;

/** Fill {name}, {missing} and {link} for one person. */
export function fillTemplate(text: string, kind: Target["kind"], name: string, issues: Issue[]) {
  const asks = issues.filter((i) => i.ask).map((i) => `• ${i.ask}`);
  return text
    .replaceAll("{name}", name || "there")
    .replaceAll("{missing}", asks.length ? asks.join("\n") : "• Check that your details are still up to date")
    .replaceAll("{link}", updateLink(kind));
}

export const TEMPLATES: { id: string; label: string; subject: string; text: string }[] = [
  {
    id: "complete",
    label: "Complete your profile",
    subject: `Please complete your ${BRAND} profile`,
    text: `Hello {name},\n\nWe reviewed your ${BRAND} profile. A few things are missing:\n{missing}\n\nIt takes about 5 minutes and helps you get noticed and trusted: {link}\n\nTeam ${BRAND}`,
  },
  {
    id: "refresh",
    label: "Check your details are current",
    subject: `Are your ${BRAND} details up to date?`,
    text: `Hello {name},\n\nPlease take a minute to check that your details on ${BRAND} are still correct (phone, email, city, current job and salary).\n\nUpdate them here: {link}\n\nTeam ${BRAND}`,
  },
  { id: "custom", label: "Write my own", subject: "", text: `Hello {name},\n\n\n\nTeam ${BRAND}` },
];
