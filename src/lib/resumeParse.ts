// Reads the text of an uploaded resume (PDF, already turned into lines) and pulls out
// the fields of our resume builder. Pure functions, so it runs and tests anywhere.
// It is a best guess: the job seeker always reviews and edits what it fills in.
import { ROLES } from "./roles";
import { SKILLS, type Education, type Job, type Resume, type Skill } from "./types";

export type ParsedJob = { company: string; title: string; from: string; to: string; duties: string };
export type ParsedEdu = { degree: string; institute: string; year: string; score: string };
export type ParsedResume = {
  fullName: string;
  email: string;
  phone: string;
  city: string;
  role: string;
  experienceYears?: number;
  skills: Skill[];
  summary: string;
  headline: string;
  openToRelocate: boolean;
  competencies: string[];
  jobs: ParsedJob[];
  education: ParsedEdu[];
  certifications: string[];
  languages: string[];
};

type Section = "head" | "summary" | "experience" | "education" | "certifications" | "skills" | "languages" | "other";

const HEADINGS: [Section, RegExp][] = [
  ["summary", /^(professional |career |profile |executive )?(summary|profile|objective|overview)$|^(career|job) objective$|^about( me)?$|^profile summary$/],
  ["experience", /^(work|professional|employment|job|relevant|career|industrial)? ?(experience|history|record|details)( details| summary)?$|^employment$|^experience$|^work history$|^organi[sz]ational experience$/],
  ["education", /^(education(al)?|academic|academics|scholastic)( qualifications?| details| background| profile| record| (and|&) (credentials|certifications?|qualifications?))?$|^credentials$|^qualifications?$|^educational$|^professional qualifications?$/],
  ["certifications", /^(certifications?|certificates?|courses?|trainings?|courses? (and|&) certifications?|certifications? (and|&) trainings?|additional qualifications?)( done| attended)?$/],
  ["skills", /^((key|technical|core|it|computer|software|professional|functional|erp|technical (and|&) erp|tools (and|&)) )?(skills?|competenc(y|ies)|expertise|skill set|strengths)( (and|&) (tools|software|abilities))?$|^software (known|proficiency)$/],
  ["languages", /^languages?( known)?$/],
  ["other", /^(personal (details|information|profile|data)|declaration|hobbies|interests|hobbies (and|&) interests|achievements|awards|projects|references?|extra[- ]curricular( activities)?|place|date|contact( details| information)?|internships?)$/],
];

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const MON = "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
const DATE = `(?:${MON}\\.?[\\s,'’-]*(?:\\d{4}|\\d{2})|\\d{1,2}[/.-]\\d{4}|\\d{4})`;
const NOW = "(?:present|current(?:ly)?|till\\s*(?:date|now)|to\\s*date|today|now|ongoing|continuing|working)";
const RANGE = new RegExp(`(${DATE})\\s*(?:-|–|—|to|till|until)\\s*(${DATE}|${NOW})`, "i");
const SINCE = new RegExp(`(?:since|from)\\s+(${DATE})`, "i");

const COMPANY_HINT = /\b(pvt|private|ltd|limited|llp|inc|corp|corporation|company|co\.|& co|and co|associates|industries|traders|trading|enterprises?|bank|group|solutions|services|technologies|international|exports?|imports?|motors|foods|pharma|textiles|chartered accountants|firm|consultants|consultancy|agency|hospital|school|university|institute|store|mart|logistics)\b/i;
const TITLE_HINT = /\b(accountant|accounts|executive|manager|assistant|officer|analyst|clerk|intern|trainee|head|director|cfo|controller|auditor|associate|consultant|article(ship)?|supervisor|incharge|in-charge|lead|specialist|cashier|bookkeeper|book keeper|coordinator|admin|administrator|engineer|developer|teacher|partner|proprietor|vp|president|gm|agm)\b/i;
const DEGREE = /\b(b\.?\s?com|m\.?\s?com|bba|mba|pgdm|pgdba|b\.?\s?a\.?|m\.?\s?a\.?|b\.?\s?sc|m\.?\s?sc|b\.?\s?tech|m\.?\s?tech|b\.?\s?e\.?|bca|mca|ph\.?\s?d|ca|cma|icwa|cs|acca|cpa|cfa|llb|diploma|graduat(e|ion)|post[- ]graduat(e|ion)|bachelor'?s?|master'?s?|12th|10th|xii|x|class\s+(x|xii|10|12)|hsc|ssc|intermediate|matric(ulation)?|senior secondary|secondary|higher secondary|inter|final|foundation)\b/i;
const INSTITUTE_HINT = /\b(university|college|institute|school|board|icai|icsi|icmai|cbse|icse|vidyalaya|academy|polytechnic|iit|iim|nit|campus|mahavidyalaya)\b/i;
const SCORE = /(\d{1,3}(?:\.\d+)?\s?%|\d(?:\.\d+)?\s?(?:\/\s?10\s?)?(?:cgpa|cpi|sgpa|gpa)|(?:cgpa|cpi|gpa)\s*[:-]?\s*\d(?:\.\d+)?|first division|second division|distinction|1st division|2nd division|pass(?:ed)?)/i;
const BULLET = /^\s*(?:[-–•*·▪●○◦►➢✓✔❖■□>\uE000-\uF8FF]|\d{1,2}[.)])\s*/;
const LABEL = /^(company|organi[sz]ation|employer|firm|designation|role|position|title|duration|period|tenure|location|place)\s*(?:name)?\s*[:–-]\s*/i;
const DUTY_HEADER = /^(key )?(roles?|responsibilit(y|ies)|duties|job profile|work profile|achievements|roles? (and|&) responsibilit(y|ies)|key result areas|kras?)\s*:?$/i;

const CITIES = ["Delhi", "New Delhi", "Mumbai", "Navi Mumbai", "Thane", "Pune", "Bengaluru", "Bangalore", "Hyderabad", "Secunderabad", "Chennai", "Kolkata", "Ahmedabad", "Surat", "Vadodara", "Rajkot", "Jaipur", "Jodhpur", "Udaipur", "Kota", "Lucknow", "Kanpur", "Noida", "Greater Noida", "Ghaziabad", "Gurugram", "Gurgaon", "Faridabad", "Sonipat", "Panipat", "Karnal", "Hisar", "Rohtak", "Ambala", "Chandigarh", "Mohali", "Panchkula", "Ludhiana", "Amritsar", "Jalandhar", "Patiala", "Bathinda", "Dehradun", "Haridwar", "Meerut", "Agra", "Aligarh", "Bareilly", "Moradabad", "Varanasi", "Prayagraj", "Allahabad", "Gorakhpur", "Patna", "Ranchi", "Jamshedpur", "Dhanbad", "Bhubaneswar", "Cuttack", "Raipur", "Bhilai", "Indore", "Bhopal", "Gwalior", "Jabalpur", "Nagpur", "Nashik", "Aurangabad", "Kolhapur", "Solapur", "Goa", "Panaji", "Mangaluru", "Mangalore", "Mysuru", "Mysore", "Hubli", "Kochi", "Cochin", "Thiruvananthapuram", "Trivandrum", "Kozhikode", "Coimbatore", "Madurai", "Tiruppur", "Salem", "Visakhapatnam", "Vijayawada", "Guntur", "Warangal", "Guwahati", "Siliguri", "Jammu", "Srinagar", "Shimla", "Bhiwadi", "Neemrana", "Alwar", "Ajmer", "Bikaner", "Rewari", "Bahadurgarh", "Zirakpur", "Haldwani", "Rudrapur"];
const CITY_RE = new RegExp(`\\b(${CITIES.map((c) => c.replace(/ /g, "\\s+")).join("|")})\\b`, "i");

const SKILL_HINTS: [Skill, RegExp][] = [
  ["Tally", /\btally\b/i],
  ["Busy", /\bbusy\b(?!\s+(schedule|season|period))/i],
  ["Excel", /\b(ms[- ]?)?excel\b|\bvlookup\b|\bpivot/i],
  ["GST", /\bgst(r|in)?\b|goods and services tax/i],
  ["TDS", /\btds\b|\btcs\b|tax deducted at source/i],
  ["Book Closing", /\b(book|books|month[- ]end|year[- ]end|quarter[- ]end)\s*(closing|close|finali[sz]ation)\b|\bfinali[sz]ation of (books|accounts)\b|\bfinal accounts\b/i],
  ["Reconciliation", /\breconcil|\bbrs\b/i],
  ["Entry Work", /\b(data|voucher|accounting|journal|purchase|sales|day[- ]to[- ]day)\s+entr(y|ies)\b|\bbook[- ]?keeping\b|\bposting\b/i],
];

const clean = (s: string) => s.replace(/\s+/g, " ").replace(/^[\s|,;:–-]+|[\s|,;:–-]+$/g, "").trim();
const headingOf = (line: string): Section | undefined => {
  const t = line.replace(/[:|.\-–_•*#]+$/g, "").replace(/^[\s•*#\-–]+/, "").replace(/\s+/g, " ").trim().toLowerCase();
  if (!t || t.length > 45 || t.split(" ").length > 5) return undefined;
  return HEADINGS.find(([, re]) => re.test(t))?.[0];
};

/** "Apr 2019", "04/2019", "2019", "Apr'19" -> "2019-04" (month 01 when only a year is known). */
export function toMonth(s: string, end = false): string {
  const t = s.toLowerCase().trim();
  if (new RegExp(`^${NOW}$`, "i").test(t)) return "";
  let m = t.match(/^(\d{1,2})[/.-](\d{4})$/);
  if (m) return `${m[2]}-${String(Math.min(12, Math.max(1, Number(m[1])))).padStart(2, "0")}`;
  m = t.match(/^([a-z]+)\.?[\s,'’-]*(\d{4}|\d{2})$/);
  if (m) {
    const mi = MONTHS.findIndex((x) => m![1].startsWith(x));
    const y = m[2].length === 2 ? (Number(m[2]) > 50 ? "19" : "20") + m[2] : m[2];
    if (mi >= 0) return `${y}-${String(mi + 1).padStart(2, "0")}`;
  }
  m = t.match(/^(\d{4})$/);
  if (m) return `${m[1]}-${end ? "12" : "01"}`;
  return "";
}

function splitSections(lines: string[]) {
  const out: Record<Section, string[]> = { head: [], summary: [], experience: [], education: [], certifications: [], skills: [], languages: [], other: [] };
  let cur: Section = "head";
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    // "Languages Known: Hindi, English" written on one line.
    const inline = line.match(/^([A-Za-z ]{3,30})\s*[:–-]\s*(.+)$/);
    const h = headingOf(line) ?? (inline ? headingOf(inline[1]) : undefined);
    if (h && inline && headingOf(inline[1]) === h && !headingOf(line)) { cur = h; out[h].push(inline[2]); continue; }
    if (h) { cur = h; continue; }
    out[cur].push(line);
  }
  return out;
}

const isBullet = (l: string) => BULLET.test(l);
const stripBullet = (l: string) => l.replace(BULLET, "").replace(/^\|\s*/, "").trim();

/** Joins lines that a PDF wrapped in the middle of a sentence. */
function joinWrapped(lines: string[]): string[] {
  const out: string[] = [];
  for (const l of lines) {
    const prev = out[out.length - 1];
    if (prev !== undefined && !isBullet(l) && /^[a-z(&,]/.test(l) && !/[.:]$/.test(prev)) out[out.length - 1] = `${prev} ${l}`;
    else out.push(l);
  }
  return out;
}

const looksLikeDuty = (l: string) => isBullet(l) || (l.length > 70 && !RANGE.test(l)) || /^(handl|prepar|maintain|manag(?:e|ed|es|ing)\b|filing|filed|file |responsib|record|process|reconcil|coordinat|ensur|assisted |assisting |worked |working |look|check|verif|generat|monitor|review|supervis(?!or)|oversee|calculat|compil|support|deal|liais|led |lead |trained|conduct|making|make |pass)/i.test(l);

function parseJobs(lines: string[]): ParsedJob[] {
  const jobs: { head: string[]; duties: string[] }[] = [];
  let cur: { head: string[]; duties: string[] } | undefined;
  for (const l of joinWrapped(lines)) {
    if (DUTY_HEADER.test(l.trim())) continue;
    const label = l.match(LABEL);
    const headerLine = !!label || RANGE.test(l) || SINCE.test(l) || !looksLikeDuty(l);
    if (headerLine) {
      // A header line after duties starts the next job.
      if (!cur || cur.duties.length) { cur = { head: [], duties: [] }; jobs.push(cur); }
      cur.head.push(l);
    } else {
      if (!cur) { cur = { head: [], duties: [] }; jobs.push(cur); }
      cur.duties.push(stripBullet(l));
    }
  }
  // Heads that have no date but sit right before one (e.g. title line, then company + dates) are already merged;
  // drop blocks with nothing usable.
  return jobs
    .map(({ head, duties }) => {
      let from = "", to = "";
      let company = "", title = "";
      const frags: string[] = [];
      for (const h of head) {
        let line = h;
        const r = line.match(RANGE);
        if (r && !from) { from = toMonth(r[1]); to = toMonth(r[2], true); line = line.replace(r[0], " | "); }
        const s = !r && line.match(SINCE);
        if (s && !from) { from = toMonth(s[1]); line = line.replace(s[0], " | "); }
        const lab = line.match(LABEL);
        if (lab) {
          const v = clean(line.slice(lab[0].length));
          const k = lab[1].toLowerCase();
          if (/company|organi|employer|firm/.test(k)) { company = company || v; continue; }
          if (/designation|role|position|title/.test(k)) { title = title || v; continue; }
          continue; // duration / location
        }
        line = line.replace(/\(\s*\|?\s*\)/g, " ");
        for (const f of line.split(/\s*[|,•]\s*|\s+[–—-]\s+|\s+at\s+|\s+@\s+/i)) {
          const c = clean(f.replace(/[()]/g, " "));
          if (c.length < 2 || /^\d+\s*(years?|yrs?|months?)/i.test(c) || /^(present|current)$/i.test(c)) continue;
          frags.push(c);
        }
      }
      const rest = frags.filter((f) => !(CITY_RE.test(f) && f.replace(CITY_RE, "").replace(/[\s,]/g, "").length < 4));
      for (const f of rest) {
        if (!company && COMPANY_HINT.test(f) && !(title === "" && TITLE_HINT.test(f) && !COMPANY_HINT.test(f))) { company = f; continue; }
        if (!title && TITLE_HINT.test(f) && !COMPANY_HINT.test(f)) { title = f; continue; }
      }
      // "Assistant Manager – Accounts & Finance": keep the department that follows the title.
      const ti = rest.indexOf(title);
      const dept = ti >= 0 ? rest[ti + 1] : undefined;
      if (dept && dept !== company && !COMPANY_HINT.test(dept) && /\b(accounts?|finance|f\s*&\s*a|tax(ation)?|audit|treasury|costing|mis)\b/i.test(dept) && dept.length < 40) title = `${title} – ${dept}`;
      for (const f of rest) {
        if (f === company || title.includes(f)) continue;
        if (!company) company = f;
        else if (!title) title = f;
      }
      return { company: company.slice(0, 120), title: title.slice(0, 80), from, to, duties: duties.filter(Boolean).slice(0, 12).join("\n") };
    })
    .filter((j) => (j.company || j.title) && (j.from || j.duties || j.company));
}

function parseEducation(lines: string[]): ParsedEdu[] {
  const groups: string[][] = [];
  for (const l of lines) {
    const t = stripBullet(l);
    const hasDegree = DEGREE.test(t) && !/^(from|at|in)\b/i.test(t);
    const last = groups[groups.length - 1];
    if (hasDegree || !last) { groups.push([t]); continue; }
    // "B.Com — The Institute of Chartered | 2018" then "Accountants of India": the name wrapped before a right-aligned year.
    const prev = last[last.length - 1].match(/^(.*?)\s*\|\s*((?:19|20)\d\d)\s*$/);
    if (prev && !/\|/.test(t) && !/\b(19|20)\d\d\b/.test(t)) last[last.length - 1] = `${prev[1]} ${t} | ${prev[2]}`;
    else last.push(t);
  }
  return groups
    .map((g) => {
      const text = g.join(" | ");
      const years = text.match(/\b(19[6-9]\d|20[0-4]\d)\b/g) ?? [];
      const score = text.match(SCORE)?.[0] ?? "";
      const frags = text
        .replace(SCORE, " | ")
        .replace(/\b(19[6-9]\d|20[0-4]\d)\b/g, " | ")
        .split(/\s*[|,]\s*|\s+[–—-]\s+|\s+from\s+/i)
        .map((f) => clean(f.replace(/[()]/g, "").replace(/^(year|passing|passed|in|with|score|marks|percentage|result)\s*[:-]?\s*/i, "")))
        .filter((f) => f.length > 1 && !/^(year|passing year|year of passing|marks|percentage|score|result|to|and)$/i.test(f));
      let degree = frags.find((f) => DEGREE.test(f) && !INSTITUTE_HINT.test(f)) ?? frags.find((f) => DEGREE.test(f)) ?? "";
      let institute = frags.find((f) => f !== degree && INSTITUTE_HINT.test(f)) ?? "";
      if (!institute) institute = frags.find((f) => f !== degree && !DEGREE.test(f) && !CITY_RE.test(f)) ?? "";
      if (!degree) degree = frags[0] ?? "";
      const tidy = (v: string) => v.replace(/\s+(in|with|from|at|of|and|year|passed|session)$/i, "").trim();
      degree = tidy(degree); institute = tidy(institute);
      if (degree.length > 80) { const m = degree.match(DEGREE); degree = m ? m[0] : degree.slice(0, 80); }
      return { degree: degree.slice(0, 80), institute: institute.slice(0, 120), year: years.length ? years[years.length - 1] : "", score: clean(score) };
    })
    .filter((e) => e.degree && !/^(qualifications?|degree|course|exam(ination)?|class|standard)$/i.test(e.degree) && (e.year || e.institute || DEGREE.test(e.degree)));
}

function listOf(lines: string[], max = 15): string[] {
  const items = lines.flatMap((l) => stripBullet(l).split(/\s*[,;|•]\s*|\s{3,}/)).map(clean).filter((x) => x.length > 1 && x.length < 80);
  return [...new Set(items)].slice(0, max);
}

const ROLE_ALIASES: [RegExp, string][] = [
  [/\bcfo\b|chief financial/, "CFO"],
  [/finance head|head\W+finance|head of (finance|accounts)/, "Head of Finance"],
  [/financ(e|ial) controller/, "Financial Controller"],
  [/\bgm\b.*financ|general manager.*financ/, "General Manager – Finance"],
  [/manager.*(f\s*&\s*a|finance)/, "Finance Manager"],
  [/manager.*account|account.*manager/, "Accounts Manager"],
  [/accounts? executive|executive.*accounts/, "Accounts Executive"],
];

/** Split on commas that are not inside brackets: "SAP (S/4HANA, ECC), Tally" -> ["SAP (S/4HANA, ECC)", "Tally"]. */
function topLevelSplit(s: string): string[] {
  const out: string[] = []; let depth = 0, cur = "";
  for (const ch of s) {
    if (ch === "(") depth++;
    if (ch === ")") depth = Math.max(0, depth - 1);
    if ((ch === "," || ch === ";" || ch === "|" || ch === "•") && depth === 0) { out.push(cur); cur = ""; } else cur += ch;
  }
  return [...out, cur];
}

/** Key skills from the skills / competencies part: "Label: a, b" lines give the label, or the items for software/tools lists. */
function parseCompetencies(lines: string[]): string[] {
  const bulleted = lines.some(isBullet);
  const joined: string[] = [];
  for (const l of lines) {
    if (bulleted && !isBullet(l) && joined.length) joined[joined.length - 1] += ` ${l}`;
    else joined.push(stripBullet(l));
  }
  const items: string[] = [];
  for (const l of joined.map((x) => stripBullet(x))) {
    const m = l.match(/^([^:]{3,50}):\s*(.+)$/);
    if (m && !/\b(erp|software|tools?|systems?|technical|it|computer|applications?)\b/i.test(m[1])) items.push(m[1]);
    else items.push(...topLevelSplit(m ? m[2] : l));
  }
  const seen = new Set<string>();
  return items.map((x) => clean(x).replace(/\.$/, "")).filter((x) => {
    const k = x.toLowerCase();
    if (x.length < 2 || x.length > 40 || seen.has(k)) return false;
    seen.add(k); return true;
  }).slice(0, 15);
}

function monthsBetween(from: string, to: string, today: string) {
  const [fy, fm] = from.split("-").map(Number);
  const [ty, tm] = (to || today.slice(0, 7)).split("-").map(Number);
  return Math.max(0, (ty - fy) * 12 + (tm - fm) + 1);
}

export function parseResumeText(lines: string[], today = new Date().toISOString().slice(0, 10)): ParsedResume {
  const all = lines.map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);
  const text = all.join("\n");
  const sec = splitSections(all);

  const email = text.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/)?.[0] ?? "";
  const phoneRaw = text.match(/(?:\+?91[\s-]*)?(?:\(0\)\s*)?[6-9]\d{2}[\s-]?\d{3}[\s-]?\d{4}|(?:\+?91[\s-]*)?[6-9]\d{4}[\s-]?\d{5}/)?.[0] ?? "";
  const phone = phoneRaw ? `+91 ${phoneRaw.replace(/\D/g, "").slice(-10)}` : "";

  // Name: first short line of the top area with only letters, not a heading or a contact line.
  const nameLine = [...sec.head, ...all].slice(0, 12).find((l) => {
    const t = l.replace(/^(name|curriculum vitae|resume|cv)\s*[:–-]?\s*/i, "").trim();
    return /^[A-Za-z][A-Za-z .']{2,40}$/.test(t) && t.split(" ").length <= 5 && !headingOf(t) && !TITLE_HINT.test(t) && !COMPANY_HINT.test(t) && !/^(curriculum vitae|resume|cv|bio ?data)$/i.test(t);
  });
  const fullName = nameLine ? clean(nameLine.replace(/^(name)\s*[:–-]?\s*/i, "")).replace(/\b([a-z])/g, (m) => m.toUpperCase()).replace(/\b([A-Z])([A-Z]+)\b/g, (_, a, b) => a + b.toLowerCase()).replace(/^(Ca|Cs|Cma|Cpa|Acca|Cfa)\b/, (m) => m.toUpperCase()) : "";

  // Headline: the "Role | Strength | Strength" line near the name.
  const headline = clean(sec.head.slice(0, 6).find((l) => l !== nameLine && (l.match(/\|/g) ?? []).length >= 2 && !/@|\d{5}/.test(l)) ?? "").slice(0, 120);
  const openToRelocate = /\b(open|willing|ready) to (re-?locat|relocation)/i.test(text);

  const cityFrom = (ls: string[]) => ls.map((l) => l.match(CITY_RE)?.[1]).find(Boolean);
  const addr = all.find((l) => /^(address|location|city|current location|residence)\s*[:–-]/i.test(l));
  let city = (addr && addr.match(CITY_RE)?.[1]) || cityFrom(sec.head) || cityFrom(sec.other) || "";
  const canon = CITIES.find((c) => c.toLowerCase() === city.toLowerCase().replace(/\s+/g, " "));
  city = canon ?? city;
  if (city === "Gurgaon") city = "Gurugram";
  if (city === "Bangalore") city = "Bengaluru";

  let jobs = parseJobs(sec.experience);
  jobs = jobs.sort((a, b) => (b.to || "9999").localeCompare(a.to || "9999") || b.from.localeCompare(a.from));
  const education = parseEducation(sec.education);

  const summary = clean(joinWrapped(sec.summary).map(stripBullet).join(" ")).slice(0, 700);
  const certifications = listOf(sec.certifications, 12);
  let languages = listOf(sec.languages, 8).filter((x) => /^[A-Za-z ]+$/.test(x) && x.split(" ").length <= 3).map((x) => x.replace(/\s*\(.*$/, ""));
  if (!languages.length) {
    const lk = all.find((l) => /languages?\s*(known|spoken)?\s*[:–-]/i.test(l));
    if (lk) languages = listOf([lk.replace(/^.*?languages?\s*(known|spoken)?\s*[:–-]\s*/i, "")], 8);
  }

  const skills = SKILL_HINTS.filter(([, re]) => re.test(text)).map(([s]) => s).filter((s) => SKILLS.includes(s));

  let experienceYears: number | undefined;
  const ym = text.match(/(\d{1,2}(?:\.\d)?)\s*\+?\s*(?:years?|yrs?)\s*(?:of\s+)?(?:\w+\s+){0,3}?experience/i);
  if (ym) experienceYears = Math.round(Number(ym[1]));
  else if (jobs.some((j) => j.from)) {
    const months = jobs.filter((j) => j.from).reduce((a, j) => a + monthsBetween(j.from, j.to, today), 0);
    experienceYears = Math.round(months / 12);
  }

  const latestTitle = (jobs[0]?.title ?? "").toLowerCase();
  const role = [...ROLES].sort((a, b) => b.length - a.length).find((r) => latestTitle && latestTitle.includes(r.toLowerCase().replace(/ – /g, " - ")))
    ?? ROLE_ALIASES.find(([re]) => re.test(latestTitle))?.[1] ?? "";

  const competencies = parseCompetencies(sec.skills);
  return { fullName, email, phone, city, role, experienceYears, skills, summary, headline, openToRelocate, competencies, jobs, education, certifications, languages };
}

/** Puts what was read from the PDF into the resume. Never overwrites what the person already wrote:
 *  empty fields are filled, jobs and degrees not already listed are added. */
export function mergeIntoResume(r: Resume, p: ParsedResume, uid: (prefix: string) => string): Resume {
  const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  const haveJobs = new Set(r.jobs.map((j) => key(j.company) + "|" + key(j.title)));
  const haveEdu = new Set(r.education.map((e) => key(e.degree)));
  const jobs: Job[] = p.jobs
    .filter((j) => !haveJobs.has(key(j.company) + "|" + key(j.title)))
    .map((j) => ({ id: uid("job"), company: j.company, title: j.title, from: j.from, to: j.to, duties: j.duties, docIds: {} }));
  const education: Education[] = p.education
    .filter((e) => !haveEdu.has(key(e.degree)))
    .map((e) => ({ id: uid("edu"), degree: e.degree, institute: e.institute, year: e.year, score: e.score }));
  const union = (a: string[], b: string[]) => [...a, ...b.filter((x) => !a.some((y) => key(y) === key(x)))];
  return {
    ...r,
    summary: r.summary.trim() ? r.summary : p.summary,
    headline: r.headline?.trim() ? r.headline : p.headline || r.headline,
    openToRelocate: r.openToRelocate || p.openToRelocate || undefined,
    competencies: union(r.competencies ?? [], p.competencies),
    jobs: [...r.jobs, ...jobs],
    education: [...r.education, ...education],
    certifications: union(r.certifications, p.certifications),
    languages: union(r.languages, p.languages),
  };
}

/** Lines of text from the PDF's positioned text pieces. Two-column layouts are read column by column. */
export type TextPiece = { str: string; x: number; y: number; w: number; h: number; page: number };
export function piecesToLines(pieces: TextPiece[]): string[] {
  const out: string[] = [];
  const pages = [...new Set(pieces.map((p) => p.page))].sort((a, b) => a - b);
  for (const pg of pages) {
    const items = pieces.filter((p) => p.page === pg && p.str.trim());
    const rows = groupRows(items);
    const split = gutterOf(items);
    if (split !== undefined) {
      const left = items.filter((p) => p.x < split);
      const right = items.filter((p) => p.x >= split);
      const width = (xs: TextPiece[]) => Math.max(...xs.map((p) => p.x + p.w)) - Math.min(...xs.map((p) => p.x));
      // Read the wider (main) column first, then the narrow sidebar (contact, skills, languages).
      const [main, side] = width(left) >= width(right) ? [left, right] : [right, left];
      for (const row of [...groupRows(main), ...groupRows(side)]) out.push(rowText(row));
    } else for (const row of rows) out.push(rowText(row));
  }
  return out.filter((l) => l.trim());
}
/** x of an empty vertical strip that splits the page into two columns with real text on both sides. */
function gutterOf(items: TextPiece[]): number | undefined {
  if (items.length < 16) return undefined;
  const minX = Math.min(...items.map((p) => p.x));
  const maxX = Math.max(...items.map((p) => p.x + p.w));
  const span = maxX - minX;
  const cover = new Array(Math.ceil(span) + 1).fill(0);
  for (const p of items) for (let x = Math.floor(p.x - minX); x < Math.ceil(p.x - minX + p.w); x++) cover[x]++;
  let best: [number, number] | undefined; // [start, length] of the widest empty strip in the middle part of the page
  for (let x = Math.floor(span * 0.15), run = 0; x < span * 0.75; x++) {
    run = cover[x] === 0 ? run + 1 : 0;
    if (run >= 12 && (!best || run > best[1])) best = [x - run + 1, run];
  }
  if (!best) return undefined;
  const split = minX + best[0] + best[1] / 2;
  const ys = (xs: TextPiece[]) => Math.max(...xs.map((p) => p.y)) - Math.min(...xs.map((p) => p.y));
  const left = items.filter((p) => p.x < split), right = items.filter((p) => p.x >= split);
  const allY = ys(items);
  if (left.length < 8 || right.length < 8 || ys(left) < allY * 0.4 || ys(right) < allY * 0.4) return undefined;
  return split;
}
function groupRows(items: TextPiece[]): TextPiece[][] {
  const sorted = [...items].sort((a, b) => b.y - a.y || a.x - b.x);
  const rows: TextPiece[][] = [];
  for (const it of sorted) {
    const row = rows[rows.length - 1];
    const tol = Math.max(2, Math.min(it.h || 10, 12) * 0.45);
    if (row && Math.abs(row[0].y - it.y) <= tol) row.push(it);
    else rows.push([it]);
  }
  return rows.map((r) => r.sort((a, b) => a.x - b.x));
}
function rowText(row: TextPiece[]): string {
  let s = "";
  for (let i = 0; i < row.length; i++) {
    const p = row[i];
    if (i > 0) {
      const gap = p.x - (row[i - 1].x + row[i - 1].w);
      const afterBullet = /^\s*[-–•*·▪●○◦►➢✓✔❖■□>\uE000-\uF8FF]\s*$/.test(row[i - 1].str);
      s += gap > 9 && !afterBullet ? " | " : gap > 1 && !s.endsWith(" ") && !p.str.startsWith(" ") ? " " : "";
    }
    s += p.str.replace(/[\uE000-\uF8FF]/g, "•"); // Wingdings/Symbol bullets come through as private-use characters
  }
  return s.replace(/\s+/g, " ").trim();
}
