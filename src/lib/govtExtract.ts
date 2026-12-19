// Reads the text of an official government job notification (web page or PDF) and picks out
// the facts the Govt jobs form needs: post name, department, dates, posts, age, fee, qualification.
// It only fills the form; the owner checks it before it goes live (or it waits for review).
import { GOVT_CATEGORIES, STATES, ALL_INDIA, type GovtCategory, type GovtJob } from "./govtJobs";

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const MON = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
const DATE_RE = new RegExp(
  [
    "(\\d{1,2})\\s*[./-]\\s*(\\d{1,2})\\s*[./-]\\s*(\\d{4}|\\d{2})\\b", // 15/01/2027, 15.01.27
    `(\\d{1,2})(?:st|nd|rd|th)?[\\s.,-]*${MON}[\\s.,-]*(\\d{4})`, // 15th January, 2027
    `${MON}[\\s.]+(\\d{1,2})(?:st|nd|rd|th)?,?\\s*(\\d{4})`, // January 15, 2027
  ].join("|"),
  "i",
);

const pad = (n: number) => String(n).padStart(2, "0");
function iso(y: number, m: number, d: number) {
  if (y < 100) y += 2000;
  if (m < 1 || m > 12 || d < 1 || d > 31 || y < 2000 || y > 2100) return "";
  const s = `${y}-${pad(m)}-${pad(d)}`;
  return new Date(s).toISOString().slice(0, 10) === s ? s : "";
}
const mon = (s: string) => MONTHS.indexOf(s.slice(0, 3).toLowerCase()) + 1;

/** The first date in a piece of text, as YYYY-MM-DD (Indian day-first order). */
export function firstDate(s: string): string {
  const m = DATE_RE.exec(s);
  if (!m) return "";
  if (m[1]) return iso(Number(m[3]), Number(m[2]), Number(m[1]));
  if (m[4]) return iso(Number(m[6]), mon(m[5]), Number(m[4]));
  return iso(Number(m[9]), mon(m[7]), Number(m[8]));
}

/** The date that follows one of the labels, within a short distance. */
function dateAfter(text: string, labels: RegExp): string {
  const re = new RegExp(labels.source, "gi");
  for (let m = re.exec(text); m; m = re.exec(text)) {
    const d = firstDate(text.slice(m.index + m[0].length, m.index + m[0].length + 90));
    if (d) return d;
  }
  return "";
}

/** The rest of the line (or the next line) after a label, tidied. */
function lineAfter(text: string, labels: RegExp, max = 160): string {
  const m = new RegExp(labels.source, "i").exec(text);
  if (!m) return "";
  const after = text.slice(m.index + m[0].length).replace(/^[\s:–—\-.)]+/, "");
  const line = (after.split("\n").find((l) => l.trim()) ?? "").trim();
  return line.length > 2 ? line.slice(0, max).replace(/[\s,;:-]+$/, "") : "";
}

const ORG_WORDS = /\b(commission|board|bank|ministry|department|directorate|corporation|limited|ltd\.?|authority|institute|council|recruitment cell|selection|university|high court|municipal|government of|govt\.? of|office of|railway|police|service)\b/i;

function guessCategory(t: string): GovtCategory {
  const s = t.toLowerCase();
  const rules: [GovtCategory, RegExp][] = [
    ["UPSC", /\bupsc\b|union public service/],
    ["SSC", /\bssc\b|staff selection commission/],
    ["Railway", /\brrb\b|\brrc\b|railway/],
    ["Banking", /\bibps\b|\bsbi\b|\brbi\b|\bnabard\b|\bbank(?:ing)?\b/],
    ["Defence & Police", /\barmy\b|\bnavy\b|air force|\bpolice\b|\bcrpf\b|\bbsf\b|\bcisf\b|\bitbp\b|\bssb\b|agniveer|defence|constable/],
    ["Teaching", /teacher|\btet\b|\bkvs\b|\bnvs\b|lecturer|professor|\bpgt\b|\btgt\b/],
    ["Audit & Accounts", /\bcag\b|audit|accounts officer|comptroller/],
    ["State PSC", /\b[a-z]{1,4}psc\b|public service commission|subordinate service|staff selection board|service selection board/],
    ["PSU", /\bpsu\b|limited|\bltd\b|corporation|\bongc\b|\bntpc\b|\bbhel\b|\bgail\b|\biocl\b|\bsail\b|\bdrdo\b|\bisro\b|\bbel\b/],
  ];
  return rules.find(([, re]) => re.test(s))?.[0] ?? "Other";
}

function guessState(t: string): string {
  const hits = STATES.filter((s) => s !== ALL_INDIA && new RegExp(`\\b${s.replace(/[&]/g, "\\$&").replace(/\s+/g, "\\s+")}\\b`, "i").test(t));
  return hits.length === 1 ? hits[0] : ALL_INDIA;
}

function guessPosts(text: string): number {
  const pats = [
    /(?:total\s+)?(?:no\.?\s*of\s+)?(?:posts?|vacanc(?:y|ies))\s*[:\-–]?\s*(\d[\d,]{0,7})\b/i,
    /\b(\d[\d,]{0,7})\s+(?:posts?|vacanc(?:y|ies))\b/i,
  ];
  for (const re of pats) {
    const n = Number(re.exec(text)?.[1]?.replace(/,/g, ""));
    if (n > 0 && n < 1_000_000 && !(n >= 1990 && n <= 2100)) return n;
  }
  return 0;
}

export type GovtDraft = Partial<Omit<GovtJob, "id" | "createdAt" | "updatedAt">>;

/** Pull what we can out of a notification's text. Fields not found are left out. */
export function extractGovt(raw: string, title?: string): GovtDraft {
  const text = raw.replace(/\r/g, "").replace(/[ \t\u00a0]+/g, " ").replace(/\n\s*\n+/g, "\n").slice(0, 60000);
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const head = lines.slice(0, 40).join("\n");
  const out: GovtDraft = {};

  const t = (title ?? "").replace(/\s+/g, " ").trim()
    || lines.find((l) => /recruitment|notification|advertisement|vacanc|exam(ination)?\b/i.test(l) && l.length >= 12 && l.length <= 160)
    || "";
  if (t) out.title = t.slice(0, 140);
  const org = lines.slice(0, 25).find((l) => ORG_WORDS.test(l) && l.length >= 6 && l.length <= 120 && !/^(advt|advertisement|notification)\b/i.test(l));
  if (org) out.org = org.replace(/[,;:.]+$/, "");

  out.lastDate = dateAfter(text, /last\s+date|closing\s+date|end\s+date|last\s+day|apply\s+(?:on\s*line\s+)?(?:before|till|by|upto|up\s+to)|(?:online\s+)?(?:application|registration|submission)[\w\s]{0,30}?(?:closes?|ends?|till|upto|up\s+to|last\s+date)/) || undefined;
  out.startDate = dateAfter(text, /start(?:ing)?\s+date|opening\s+date|commencement|apply\s+from|dates?\s+(?:for|of)\s+(?:submission|online\s+application)[\w\s]{0,30}?:|(?:online\s+)?(?:application|registration)[\w\s]{0,25}?(?:starts?|begins?|opens?|from)/) || undefined;
  out.examDate = dateAfter(text, /(?:date\s+of\s+(?:the\s+)?(?:exam(?:ination)?|cbt|test))|(?:exam(?:ination)?|cbt|written\s+test)\s+(?:date|on|will\s+be\s+held)/) || undefined;
  // "Online registration: 01.08.2026 to 21.08.2026": a date range on an application line gives both dates.
  if (!out.lastDate) {
    const line = lines.find((l) => /registration|application|apply|submission/i.test(l) && /\b(?:to|till|upto|up to)\b|[–-]\s*\d/i.test(l) && firstDate(l));
    if (line) {
      const m = DATE_RE.exec(line)!;
      const second = firstDate(line.slice(m.index + m[0].length));
      if (second) { out.lastDate = second; out.startDate ??= firstDate(line); }
    }
  }
  if (out.startDate && out.lastDate && out.startDate > out.lastDate) out.startDate = undefined;

  const posts = guessPosts(text);
  if (posts) out.posts = posts;
  const age = lineAfter(text, /\bage\s*limit\b|\bage\s*\(as\s+on[^)]*\)/i, 120) || /\b(\d{2})\s*(?:to|-|–)\s*(\d{2})\s*years\b/i.exec(text)?.[0] || "";
  if (age) out.ageLimit = age;
  const fee = lineAfter(text, /\b(?:application|examination|exam)\s+fees?\b|\bfees?\s*(?:details|payable)?\s*:/i, 140);
  if (fee) out.fee = fee;
  const q = lineAfter(text, /\b(?:essential\s+)?(?:educational\s+)?qualifications?\b(?:\s*\/\s*eligibility)?/i, 220);
  if (q) out.qualification = q;
  const pay = lineAfter(text, /\bpay\s*(?:scale|level|band)\b|\bsalary\b|\bemoluments\b/i, 140);
  if (pay) out.salary = pay;
  const sel = lineAfter(text, /\bselection\s+(?:process|procedure)\b|\bmode\s+of\s+selection\b/i, 200);
  if (sel) out.selection = sel;

  const blob = `${out.title ?? ""}\n${out.org ?? ""}\n${head}`;
  out.category = guessCategory(blob);
  out.state = guessState(`${out.title ?? ""} ${out.org ?? ""}`);
  for (const k of Object.keys(out) as (keyof GovtDraft)[]) if (out[k] === undefined || out[k] === "") delete out[k];
  if (!GOVT_CATEGORIES.includes(out.category as GovtCategory)) delete out.category;
  return out;
}
