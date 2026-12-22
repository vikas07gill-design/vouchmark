// What CareerChinta works on right now: accounts & finance jobs in Delhi NCR.
// Other fields stay in roles.ts and old data stays saved; they are only hidden.
// To open a field again, add its label to OPEN_FIELDS.
import { ROLE_GROUPS, roleGroupOf } from "./roles";

export const OPEN_FIELDS = ["Accounts & Finance"];
export const AREA = "Delhi NCR";
export const NCR_CITIES = ["Delhi", "Gurugram", "Noida", "Greater Noida", "Ghaziabad", "Faridabad"];

export const OPEN_GROUPS = ROLE_GROUPS.filter((g) => OPEN_FIELDS.includes(g.label));
export const OPEN_ROLES = OPEN_GROUPS.flatMap((g) => g.roles);

const FINANCE_TITLE = /\b(accountants?|accountancy|accounting|accounts|bookkeep\w*|financ\w*|cfo|tax\w*|audit\w*|tally|gst|tds|payables?|receivables?|chartered)\b/i;
/** For job titles typed by hand or taken from other job sites. "Account Manager" is a sales job, so "account" alone does not count. */
export const isFinanceTitle = (title: string) => FINANCE_TITLE.test(title);

const NCR = /\b(delhi|ncr|gurugram|gurgaon|noida|ghaziabad|faridabad|manesar|sonipat|bahadurgarh)\b/i;
export const inArea = (city: string) => NCR.test(city);

export const roleOpen = (role: string) => {
  const g = roleGroupOf(role);
  return g ? OPEN_FIELDS.includes(g) : isFinanceTitle(role);
};
export const jobOpen = (j: { role: string; city: string }) => roleOpen(j.role) && inArea(j.city);
