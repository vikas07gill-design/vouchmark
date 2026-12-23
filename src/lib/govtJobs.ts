// Government job notices (sarkari naukri). The owner adds each notice by hand from the official
// notification; the site shows the key facts and links to the official website and PDF for applying.
// Nothing is scraped from other sarkari-result sites.

export const GOVT_CATEGORIES = ["Banking", "SSC", "Railway", "PSU", "State PSC", "UPSC", "Defence & Police", "Teaching", "Audit & Accounts", "Other"] as const;
export type GovtCategory = (typeof GOVT_CATEGORIES)[number];

export const ALL_INDIA = "All India";
export const STATES = [
  ALL_INDIA, "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat", "Haryana", "Himachal Pradesh",
  "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha",
  "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
  "Andaman & Nicobar", "Chandigarh", "Dadra & Nagar Haveli and Daman & Diu", "Delhi", "Jammu & Kashmir", "Ladakh", "Lakshadweep", "Puducherry",
];

export type GovtJob = {
  id: string;
  /** e.g. "SSC CGL 2027 – Combined Graduate Level" */
  title: string;
  /** Department or recruiting body, e.g. "Staff Selection Commission". */
  org: string;
  category: GovtCategory;
  /** A state name, or "All India". */
  state: string;
  /** Total posts / vacancies; 0 = not announced. */
  posts: number;
  qualification: string;
  ageLimit: string;
  /** Application fee, as text, e.g. "₹100 (SC/ST/Women: free)". */
  fee: string;
  /** Pay, as text, e.g. "Level 4–7 (₹25,500 – ₹1,51,100)". */
  salary: string;
  /** YYYY-MM-DD dates. lastDate is required; the others may be "". */
  startDate: string;
  lastDate: string;
  examDate: string;
  /** How people are picked, one line, e.g. "Tier 1 + Tier 2 exam, document check". */
  selection: string;
  /** Extra points, one per line. */
  details: string;
  /** Official apply page (must be https). */
  applyUrl: string;
  /** Official notification PDF (optional). */
  notificationUrl: string;
  /** Owner's pick: shown with a "Featured" tag and first in the list. */
  featured: boolean;
  /** Found automatically from a feed and not checked yet: only the owner sees it. */
  draft?: boolean;
  /** Where it was found (feed item link), for auto-found notices. */
  sourceUrl?: string;
  createdAt: string;
  updatedAt: string;
};

/** Today's date in India (YYYY-MM-DD). Last dates are Indian dates. */
export function todayIST(now = new Date()) {
  return new Date(now.getTime() + 330 * 60000).toISOString().slice(0, 10);
}

/** Whole days from today (India) to the last date. Negative once closed. */
export function daysLeft(lastDate: string, now = new Date()) {
  return Math.round((Date.parse(lastDate) - Date.parse(todayIST(now))) / 86400000);
}

export type GovtStatus = "upcoming" | "open" | "closing" | "closed";
export function govtStatus(j: Pick<GovtJob, "startDate" | "lastDate">, now = new Date()): GovtStatus {
  const t = todayIST(now);
  if (j.lastDate < t) return "closed";
  if (j.startDate && j.startDate > t) return "upcoming";
  return daysLeft(j.lastDate, now) <= 7 ? "closing" : "open";
}

/** Closed notices stay visible (marked Closed) for this many days, then drop off the public page. */
export const KEEP_CLOSED_DAYS = 30;

/** A short link name for the job: /govt-jobs/ssc-cgl-2027-<id>. */
export function govtSlug(j: Pick<GovtJob, "id" | "title">) {
  const words = j.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-+$/, "");
  return words ? `${words}-${j.id}` : j.id;
}
/** Browser and Google title: the post name (cut at 70 letters), then the last date and brand only if they fit. */
export function govtPageTitle(title: string, lastDate: string, brand: string) {
  let t = title.length > 70 ? `${title.slice(0, 69).replace(/\s+\S*$/, "")}…` : title;
  for (const part of [`Last date ${lastDate}`, brand]) {
    if (`${t} · ${part}`.length > 70) break;
    t += ` · ${part}`;
  }
  return t;
}
/** The id is the last part of the slug. */
export const idFromSlug = (slug: string) => decodeURIComponent(slug).split("-").pop() ?? "";

const txt = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+\n/g, "\n").trim().slice(0, max) : "");
const date = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) ? v : "");
const url = (v: unknown) => {
  const s = txt(v, 500);
  if (!s) return "";
  try {
    const u = new URL(s);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
};

/** Check and tidy what the owner typed. Returns the clean notice or a plain-words problem. */
export function cleanGovtJob(raw: Partial<GovtJob>, prev?: GovtJob): { job: Omit<GovtJob, "id" | "createdAt" | "updatedAt"> } | { error: string } {
  const title = txt(raw.title, 140);
  const org = txt(raw.org, 120);
  const lastDate = date(raw.lastDate);
  const applyUrl = url(raw.applyUrl);
  const notificationUrl = url(raw.notificationUrl);
  if (!title) return { error: "Add the post name." };
  if (!org) return { error: "Add the department or recruiting body." };
  if (!lastDate) return { error: "Add the last date to apply." };
  if (!applyUrl) return { error: applyUrl === null ? "The apply link must be a web link (http:// or https://)" : "Add the official apply link." };
  if (notificationUrl === null) return { error: "The notification link must be a web link (http:// or https://)" };
  const startDate = date(raw.startDate);
  if (startDate && startDate > lastDate) return { error: "The start date is after the last date." };
  const category = GOVT_CATEGORIES.includes(raw.category as GovtCategory) ? (raw.category as GovtCategory) : (prev?.category ?? "Other");
  const state = STATES.includes(raw.state ?? "") ? raw.state! : ALL_INDIA;
  const posts = Math.max(0, Math.min(1_000_000, Math.floor(Number(raw.posts) || 0)));
  return {
    job: {
      title, org, category, state, posts,
      qualification: txt(raw.qualification, 300), ageLimit: txt(raw.ageLimit, 200), fee: txt(raw.fee, 200), salary: txt(raw.salary, 200),
      startDate, lastDate, examDate: date(raw.examDate), selection: txt(raw.selection, 300), details: txt(raw.details, 3000),
      applyUrl, notificationUrl: notificationUrl ?? "", featured: raw.featured === true,
    },
  };
}

/** Order for the public list: open ones first (featured first, then nearest last date), then upcoming, then closed. */
export function sortGovt(list: GovtJob[], now = new Date()) {
  const rank: Record<GovtStatus, number> = { closing: 0, open: 0, upcoming: 1, closed: 2 };
  return [...list].sort((a, b) => {
    const r = rank[govtStatus(a, now)] - rank[govtStatus(b, now)];
    if (r) return r;
    if (a.featured !== b.featured) return a.featured ? -1 : 1;
    return govtStatus(a, now) === "closed" ? b.lastDate.localeCompare(a.lastDate) : a.lastDate.localeCompare(b.lastDate);
  });
}

export const STATUS_LABEL: Record<GovtStatus, string> = { upcoming: "Starts soon", open: "Apply now", closing: "Closing soon", closed: "Closed" };
