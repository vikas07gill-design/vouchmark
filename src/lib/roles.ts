// Job roles offered in every "Role" picker (job seeker profile, job posts, salary guide).
// Roles are stored as plain text, so adding a role here needs no data change.
export const ROLE_GROUPS: { label: string; roles: string[] }[] = [
  { label: "Accounts", roles: ["Accounts Executive", "Accountant", "Senior Accountant", "Accounts Manager", "Senior Accounts Manager"] },
  { label: "Tax & audit", roles: ["Tax Manager", "Internal Audit Manager"] },
  { label: "Finance", roles: ["Finance Manager", "Senior Finance Manager", "Financial Controller", "Assistant General Manager – Finance", "General Manager – Finance"] },
  { label: "Leadership", roles: ["Head of Finance", "Finance Director", "VP – Finance", "CFO"] },
];

export const ROLES = ROLE_GROUPS.flatMap((g) => g.roles);

// How senior a role is, used by the salary guide: 0 = entry, 1 = standard, 2 = senior, 3 = manager, 4 = senior manager, 5 = leadership.
export const ROLE_LEVEL: Record<string, number> = {
  "Accounts Executive": 0, Accountant: 1, "Senior Accountant": 2, "Accounts Manager": 2,
  "Senior Accounts Manager": 3, "Tax Manager": 3, "Internal Audit Manager": 3, "Finance Manager": 3,
  "Senior Finance Manager": 4, "Financial Controller": 4, "Assistant General Manager – Finance": 4,
  "General Manager – Finance": 5, "Head of Finance": 5, "Finance Director": 5, "VP – Finance": 5, CFO: 5,
};
export const roleLevel = (role: string) => ROLE_LEVEL[role] ?? 1;
