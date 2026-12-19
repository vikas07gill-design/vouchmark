// Fill the "Post a job" form from a company's own job ad: a link to it (Naukri, LinkedIn,
// Indeed, the company's careers page) or its pasted text. We read only the one page the
// company points us to, on their request, to copy their own job into their own post.
import { SALARY_SLABS } from "./config";
import { ROLES } from "./roles";
import type { Skill } from "./types";

export type ImportedJob = {
  title: string;
  /** One of ROLES when one fits, else "". */
  role: string;
  city: string;
  slabId: string;
  skills: Skill[];
  openings: number;
  /** The job's duties and requirements as short points. */
  details: string[];
};

const CITIES = [
  "Delhi", "New Delhi", "Gurugram", "Gurgaon", "Noida", "Greater Noida", "Ghaziabad", "Faridabad", "Mumbai", "Navi Mumbai", "Thane", "Pune",
  "Bengaluru", "Bangalore", "Hyderabad", "Secunderabad", "Chennai", "Kolkata", "Ahmedabad", "Surat", "Vadodara", "Rajkot", "Jaipur", "Udaipur",
  "Lucknow", "Kanpur", "Indore", "Bhopal", "Nagpur", "Nashik", "Chandigarh", "Mohali", "Panchkula", "Ludhiana", "Amritsar", "Jalandhar",
  "Dehradun", "Coimbatore", "Kochi", "Cochin", "Thiruvananthapuram", "Visakhapatnam", "Vijayawada", "Bhubaneswar", "Patna", "Ranchi",
  "Raipur", "Guwahati", "Goa", "Mysuru", "Mysore", "Madurai", "Agra", "Varanasi", "Meerut", "Sonipat", "Panipat", "Karnal", "Hisar", "Rohtak", "Jodhpur",
];
const CITY_ALIAS: Record<string, string> = { Gurgaon: "Gurugram", Bangalore: "Bengaluru", Cochin: "Kochi", Mysore: "Mysuru", Secunderabad: "Hyderabad" };

const SKILL_WORDS: [Skill, RegExp][] = [
  ["Tally", /\btally\b/i], ["Busy", /\bbusy\s*(accounting|software|erp|win)\b|\bbusy\b[^.\n]{0,30}\btally\b|\btally\b[^.\n]{0,30}\bbusy\b/i], ["GST", /\bgst\b|gstr/i], ["TDS", /\btds\b/i],
  ["Excel", /\b(ms[-\s]?)?excel\b|vlookup|pivot/i], ["Book Closing", /book[s]?\s*clos|month[-\s]?end\s*clos|finali[sz]ation/i],
  ["Reconciliation", /reconcil/i], ["Entry Work", /\b(data|voucher|accounting)\s*entr(y|ies)\b/i],
];

const decode = (s: string) => s
  .replace(/<\s*(br|\/p|\/li|\/div|\/h\d)[^>]*>/gi, "\n").replace(/<li[^>]*>/gi, "\n• ").replace(/<[^>]+>/g, " ")
  .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"')
  .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));

/** The role from ROLES that best fits a job title, e.g. "Sr. Accountant - GST" → "Senior Accountant". */
export function matchRole(title: string) {
  const t = " " + title.toLowerCase().replace(/\bsr\.?\b/g, "senior").replace(/\bexec\b/g, "executive").replace(/\bmgr\b/g, "manager").replace(/[^a-z ]/g, " ").replace(/\s+/g, " ") + " ";
  const hits = ROLES.filter((r) => t.includes(" " + r.toLowerCase().replace(/[^a-z ]/g, " ").replace(/\s+/g, " ").trim() + " "));
  if (hits.length) return hits.sort((a, b) => b.length - a.length)[0];
  if (/\bcfo\b|chief financial/.test(t)) return "CFO";
  if (/head of finance|finance head/.test(t)) return "Head of Finance";
  if (/\baccounts? (assistant|associate|executive|officer)\b/.test(t)) return "Accounts Executive";
  if (/\baccounts? manager\b/.test(t)) return "Accounts Manager";
  if (/\bfinance manager\b/.test(t)) return "Finance Manager";
  if (/\btax\b/.test(t)) return "Tax Manager";
  if (/\baudit/.test(t)) return "Internal Audit Manager";
  if (/\baccountant\b/.test(t)) return "Accountant";
  return "";
}

export function findCity(text: string) {
  let best: { city: string; at: number } | undefined;
  for (const c of CITIES) {
    const m = new RegExp(`\\b${c}\\b`, "i").exec(text);
    if (m && (!best || m.index < best.at)) best = { city: CITY_ALIAS[c] ?? c, at: m.index };
  }
  return best?.city ?? "";
}

/** Monthly rupees from a number and its unit (lakh, k, per year...). */
function monthly(n: number, unit: string, perYear: boolean) {
  const u = unit.toLowerCase();
  let v = n * (/^(l|lac|lacs|lakh|lakhs|lpa)$/.test(u) ? 100000 : /^(k|thousand)$/.test(u) ? 1000 : /^(cr|crore)$/.test(u) ? 10000000 : 1);
  if (perYear || /^lpa$/.test(u)) v /= 12;
  return v;
}

const NUM = String.raw`(\d[\d,]*(?:\.\d+)?)`;
const UNIT = String.raw`(lpa|lacs?|lakhs?|l|k|thousand|cr|crore)`;
const CUR = String.raw`(?:₹|rs\.?|inr)`;
const PER = String.raw`(p\.?\s?a\.?|per\s*annum|per\s*year|annual(?:ly)?|yearly|\/\s*year|a\s*year|pm|p\.m\.|per\s*month|\/\s*month|monthly|a\s*month)`;
const SALARY_RES = [
  // a range: "3-5 Lacs P.A.", "₹25,000 - ₹35,000 per month"
  new RegExp(String.raw`${CUR}?\s*${NUM}\s*${UNIT}?\s*(?:-|–|to)\s*${CUR}?\s*${NUM}\s*${UNIT}?\s*${PER}?`, "gi"),
  // one figure with a currency or a unit: "Rs 45k per month", "6 LPA"
  new RegExp(String.raw`()()${CUR}\s*${NUM}\s*${UNIT}?\s*${PER}?|()()${NUM}\s*${UNIT}\s*${PER}?`, "gi"),
];

/** The salary slab for a salary line, e.g. "3-5 Lacs P.A." or "₹25,000 - ₹35,000 per month". Experience ("3-6 Years") is skipped. */
export function salarySlab(text: string): string {
  for (const re of SALARY_RES) {
    re.lastIndex = 0;
    for (let m = re.exec(text); m; m = re.exec(text)) {
      // Normalise both patterns to: n1, unit1, n2, unit2, per
      const g = re === SALARY_RES[0]
        ? { n1: m[1], u1: m[2], n2: m[3], u2: m[4], per: m[5] }
        : m[3] !== undefined ? { n1: m[3], u1: m[4], n2: m[3], u2: m[4], per: m[5] } : { n1: m[8], u1: m[9], n2: m[8], u2: m[9], per: m[10] };
      if (!g.per && /^\s*(years?|yrs?|months?|days?|%)/i.test(text.slice(m.index + m[0].length))) continue;
      const n1 = Number((g.n1 ?? "").replace(/,/g, "")), n2 = Number((g.n2 ?? g.n1 ?? "").replace(/,/g, ""));
      if (!(n1 > 0)) continue;
      const unit = g.u2 || g.u1 || "";
      const per = (g.per || "").toLowerCase();
      let perYear = /a|year|annual/.test(per) && !/month|pm|p\.m/.test(per);
      if (!per && /^(l|lac|lacs|lakh|lakhs|lpa|cr|crore)$/i.test(unit)) perYear = true; // "3-5 Lacs" is a yearly CTC in India
      const lo = monthly(n1, g.u1 || unit, perYear), hi = monthly(n2, unit, perYear);
      let mid = (lo + hi) / 2;
      if (!per && !unit && mid > 400000) mid /= 12; // a bare big number is a yearly figure
      if (mid < 3000) continue; // not a salary
      return SALARY_SLABS.find((s) => mid >= s.min && mid < s.max)?.id ?? (mid < SALARY_SLABS[0].min ? SALARY_SLABS[0].id : "");
    }
  }
  return "";
}

export function findSkills(text: string): Skill[] {
  return SKILL_WORDS.filter(([, re]) => re.test(text)).map(([s]) => s);
}

/** Lines that read like duties or requirements, as short points. */
export function toPoints(text: string): string[] {
  const out: string[] = [];
  for (const raw of decode(text).split(/\n|(?<=[.;])\s+(?=[A-Z•\-*])|\s•\s/)) {
    const l = raw.replace(/^[\s•\-*·▪●◦–\d.)]+/, "").replace(/\s+/g, " ").trim();
    if (l.length < 12 || l.length > 220) continue;
    if (/^(job description|about (the )?(company|us|role)|roles? and responsibilities|key responsibilities|requirements?|qualifications?|desired candidate profile|perks|benefits|salary|location|industry|department|employment type|role category|education|key skills|apply|share|save)\b/i.test(l) && l.length < 40) continue;
    if (out.some((x) => x.toLowerCase() === l.toLowerCase())) continue;
    out.push(l.replace(/[.;]$/, ""));
    if (out.length >= 12) break;
  }
  return out;
}

const numOr = (v: unknown, d: number) => { const n = Math.floor(Number(v)); return n >= 1 && n <= 500 ? n : d; };

/** A schema.org JobPosting (what Naukri, LinkedIn, Indeed and most careers pages put in the page for Google). */
export function fromJobPosting(p: Record<string, unknown>): ImportedJob {
  const title = decode(String(p.title ?? "")).trim().slice(0, 120);
  const desc = decode(String(p.description ?? ""));
  const locs = (Array.isArray(p.jobLocation) ? p.jobLocation : [p.jobLocation]).filter(Boolean) as { address?: Record<string, unknown> }[];
  const locText = locs.map((l) => [l.address?.addressLocality, l.address?.addressRegion].filter(Boolean).join(" ")).join(" ");
  const sal = (p.baseSalary ?? {}) as { value?: { minValue?: unknown; maxValue?: unknown; value?: unknown; unitText?: unknown } };
  const v = sal.value ?? {};
  const unit = String(v.unitText ?? "YEAR").toUpperCase();
  const lo = Number(v.minValue ?? v.value), hi = Number(v.maxValue ?? v.minValue ?? v.value);
  let slabId = "";
  if (lo > 0) {
    const mid = ((lo + (hi > 0 ? hi : lo)) / 2) / (unit === "MONTH" ? 1 : unit === "WEEK" ? 12 / 52 : unit === "DAY" ? 1 / 26 : unit === "HOUR" ? 1 / 208 : 12);
    slabId = SALARY_SLABS.find((s) => mid >= s.min && mid < s.max)?.id ?? "";
  }
  const all = `${title}\n${desc}\n${String(p.skills ?? "")}\n${String(p.qualifications ?? "")}`;
  return {
    title, role: matchRole(title), city: findCity(locText) || decode(String(locs[0]?.address?.addressLocality ?? "")).trim().slice(0, 60) || findCity(desc),
    slabId: slabId || salarySlab(desc), skills: findSkills(all), openings: numOr(p.totalJobOpenings, 1), details: toPoints(String(p.description ?? "")),
  };
}

/** Pasted job text (from Naukri, LinkedIn, WhatsApp...). */
export function fromText(text: string): ImportedJob {
  const t = decode(text).slice(0, 20000);
  const lines = t.split("\n").map((l) => l.trim()).filter(Boolean);
  const titleLine = lines.find((l) => l.length < 90 && matchRole(l)) ?? lines[0] ?? "";
  const open = /(\d{1,3})\s*(openings?|vacanc(y|ies)|positions?|posts?)\b/i.exec(t) ?? /\b(openings?|vacanc(?:y|ies)|positions?)\s*[:\-]?\s*(\d{1,3})\b/i.exec(t);
  const openings = open ? numOr(/\d/.test(open[1]) ? open[1] : open[2], 1) : 1;
  return {
    title: titleLine.slice(0, 120), role: matchRole(titleLine) || matchRole(t.slice(0, 400)), city: findCity(t), slabId: salarySlab(t),
    skills: findSkills(t), openings, details: toPoints(bodyLines(lines, titleLine).join("\n")),
  };
}

/** The job's body: from its "Job description / Responsibilities" heading on, when it has one. */
function bodyLines(lines: string[], titleLine: string) {
  const at = lines.findIndex((l) => l.length < 60 && /^(job description|roles? (and|&) responsibilities|key responsibilities|responsibilities|what you('| wi)ll do|job responsibilities|duties)\b/i.test(l));
  return (at >= 0 ? lines.slice(at + 1) : lines).filter((l) => l !== titleLine);
}

/** Find a JobPosting in a page's JSON-LD blocks. */
export function jobPostingIn(html: string): Record<string, unknown> | undefined {
  const re = /<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi;
  for (let m = re.exec(html); m; m = re.exec(html)) {
    let data: unknown;
    try { data = JSON.parse(m[1].trim()); } catch { continue; }
    const stack: unknown[] = [data];
    while (stack.length) {
      const x = stack.pop();
      if (Array.isArray(x)) { stack.push(...x); continue; }
      if (x && typeof x === "object") {
        const o = x as Record<string, unknown>;
        const type = o["@type"];
        if (type === "JobPosting" || (Array.isArray(type) && type.includes("JobPosting"))) return o;
        if (o["@graph"]) stack.push(o["@graph"]);
      }
    }
  }
  return undefined;
}

/** Page text without scripts and menus, for pages that carry no JobPosting. */
export function pageText(html: string) {
  const body = html.replace(/<(script|style|noscript|svg|nav|header|footer)[\s\S]*?<\/\1>/gi, " ");
  const og = /<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)/i.exec(html)?.[1] ?? /<title>([^<]+)/i.exec(html)?.[1] ?? "";
  return `${decode(og)}\n${decode(body)}`.replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n");
}
