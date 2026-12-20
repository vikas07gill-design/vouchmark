// Job roles offered in every "Role" picker (job seeker profile, job posts, salary guide).
// Roles are stored as plain text, so adding a role or a field here needs no data change.
// CareerChinta is for every kind of job: each field ("group") has its own roles and its own skill chips.
export type RoleGroup = { label: string; roles: string[]; skills: string[] };

export const ROLE_GROUPS: RoleGroup[] = [
  { label: "Sales & Business Development", roles: ["Sales Executive", "Field Sales Executive", "Business Development Executive", "Inside Sales / Tele-sales", "Sales Manager", "Business Development Manager", "Area Sales Manager", "Regional Sales Manager"],
    skills: ["Lead generation", "Cold calling", "Field sales", "Negotiation", "CRM", "B2B sales", "Target achievement", "Client handling"] },
  { label: "Marketing", roles: ["Marketing Executive", "Digital Marketing Executive", "Social Media Executive", "Content Writer", "SEO Executive", "Marketing Manager", "Brand Manager"],
    skills: ["Social media", "SEO", "Google Ads", "Meta Ads", "Content writing", "Canva", "Email marketing", "Campaign planning"] },
  { label: "IT & Software", roles: ["Software Developer", "Web Developer", "Frontend Developer", "Backend Developer", "Mobile App Developer", "Software Tester / QA", "Data Analyst", "IT Support Engineer", "System Administrator", "Project Manager – IT"],
    skills: ["JavaScript", "React", "Python", "Java", "SQL", "Node.js", "Testing", "Networking"] },
  { label: "Customer Support & BPO", roles: ["Customer Support Executive", "Telecaller", "Call Centre Executive", "Chat Support Executive", "Team Leader – Customer Support"],
    skills: ["English communication", "Hindi communication", "Voice process", "Chat process", "Complaint handling", "Typing speed", "CRM"] },
  { label: "HR & Admin", roles: ["HR Executive", "HR Recruiter", "HR Generalist", "HR Manager", "Admin Executive", "Office Assistant", "Receptionist", "Front Office Executive"],
    skills: ["Recruitment", "Payroll", "Onboarding", "Employee relations", "MS Office", "Office management", "Vendor handling"] },
  { label: "Operations & Supply Chain", roles: ["Operations Executive", "Operations Manager", "Back Office Executive", "Data Entry Operator", "Logistics Executive", "Store Keeper", "Warehouse Supervisor", "Purchase Executive", "Purchase Manager"],
    skills: ["Inventory", "Purchase", "Logistics", "Dispatch", "MIS reports", "Vendor management", "Excel", "Data entry"] },
  { label: "Accounts & Finance", roles: ["Accounts Executive", "Accountant", "Senior Accountant", "Accounts Manager", "Senior Accounts Manager", "Tax Manager", "Internal Audit Manager", "Finance Manager", "Senior Finance Manager", "Financial Controller", "Assistant General Manager – Finance", "General Manager – Finance", "Head of Finance", "Finance Director", "VP – Finance", "CFO"],
    skills: ["Tally", "Busy", "Excel", "GST", "TDS", "Book Closing", "Reconciliation", "Entry Work"] },
  { label: "Banking & Insurance", roles: ["Relationship Manager", "Loan Officer", "Insurance Advisor", "Bank Branch Executive", "Credit Analyst"],
    skills: ["Loans", "KYC", "Cross-selling", "Insurance sales", "Credit appraisal", "Client handling"] },
  { label: "Engineering & Manufacturing", roles: ["Production Engineer", "Mechanical Engineer", "Electrical Engineer", "Civil Engineer / Site Engineer", "Quality Engineer", "Maintenance Engineer", "Production Supervisor", "Technician / ITI"],
    skills: ["AutoCAD", "Quality checks", "Machine maintenance", "Site supervision", "Production planning", "Safety", "ISO"] },
  { label: "Teaching & Education", roles: ["Teacher", "Tutor", "Counsellor", "Trainer"],
    skills: ["Lesson planning", "Classroom management", "Online teaching", "Subject knowledge", "Student counselling"] },
  { label: "Healthcare", roles: ["Nurse", "Pharmacist", "Lab Technician", "Medical Representative", "Hospital Front Desk"],
    skills: ["Patient care", "Medicine knowledge", "Lab tests", "Doctor visits", "Hospital software"] },
  { label: "Design & Media", roles: ["Graphic Designer", "UI/UX Designer", "Video Editor", "Photographer"],
    skills: ["Photoshop", "Illustrator", "Figma", "Canva", "Premiere Pro", "After Effects"] },
  { label: "Retail, Hospitality & Delivery", roles: ["Store Manager", "Sales Associate", "Cashier", "Hotel Staff", "Chef / Cook", "Delivery Executive", "Driver", "Security Guard"],
    skills: ["Customer service", "Billing / POS", "Cash handling", "Driving licence", "Two-wheeler", "Food handling"] },
  { label: "Leadership", roles: ["Team Leader", "General Manager", "Business Head", "Director", "CEO / Founder's Office"],
    skills: ["Team management", "Strategy", "P&L ownership", "Hiring", "Reporting"] },
];

export const ROLES = ROLE_GROUPS.flatMap((g) => g.roles);

/** The field a role belongs to, e.g. "Accountant" → "Accounts & Finance". "" for a role typed in by hand. */
export const roleGroupOf = (role: string) => ROLE_GROUPS.find((g) => g.roles.includes(role))?.label ?? "";

/** Accounts & finance roles keep the GST/TDS/Tally test, courses and salary bump; other fields get general wording. */
export const isFinanceRole = (role: string) => {
  const g = roleGroupOf(role);
  if (g) return g === "Accounts & Finance";
  return /account|financ|\bcfo\b|tax|audit|tally/i.test(role);
};

/** Skill chips for a role's field; a role not in the list gets every field's chips. */
export function skillsForRole(role: string): string[] {
  const g = ROLE_GROUPS.find((x) => x.roles.includes(role));
  return g ? g.skills : [...new Set(ROLE_GROUPS.flatMap((x) => x.skills))];
}

/** All skill chips across fields, for filters. */
export const ALL_SKILLS = [...new Set(ROLE_GROUPS.flatMap((g) => g.skills))];

// How senior a role is, used by the salary guide: 0 = entry, 1 = standard, 2 = senior, 3 = manager, 4 = senior manager, 5 = leadership.
export const ROLE_LEVEL: Record<string, number> = {
  "Accounts Executive": 0, Accountant: 1, "Senior Accountant": 2, "Accounts Manager": 2,
  "Senior Accounts Manager": 3, "Tax Manager": 3, "Internal Audit Manager": 3, "Finance Manager": 3,
  "Senior Finance Manager": 4, "Financial Controller": 4, "Assistant General Manager – Finance": 4,
  "General Manager – Finance": 5, "Head of Finance": 5, "Finance Director": 5, "VP – Finance": 5, CFO: 5,
  "Office Assistant": 0, "Data Entry Operator": 0, Telecaller: 0, "Delivery Executive": 0, "Security Guard": 0, Cashier: 0,
  Driver: 0, "Sales Associate": 0, "Hotel Staff": 0, Receptionist: 0, Tutor: 0,
  "Team Leader": 2, "General Manager": 5, "Business Head": 5, Director: 5, "CEO / Founder's Office": 5,
};

/** Seniority from the list above, else guessed from the title's words. */
export function roleLevel(role: string): number {
  if (role in ROLE_LEVEL) return ROLE_LEVEL[role];
  const t = role.toLowerCase();
  if (/\b(cfo|ceo|cto|coo|head|director|vp|vice president|chief|general manager)\b/.test(t)) return 5;
  if (/\b(senior manager|regional|zonal)\b/.test(t)) return 4;
  if (/\bmanager\b/.test(t)) return 3;
  if (/\b(senior|sr\.?|lead|leader|supervisor)\b/.test(t)) return 2;
  if (/\b(assistant|trainee|intern|fresher|helper|operator)\b/.test(t)) return 0;
  return 1;
}
