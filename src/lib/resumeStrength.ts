// "Resume strength": a simple checklist score shown while building a resume, with the next
// thing to do. Plain rules, no AI. `step` is the builder step that fixes each item.
import { toPoints } from "./format";
import type { Candidate, Resume } from "./types";

export type StrengthItem = { id: string; label: string; done: boolean; weight: number; step: number };

export function resumeStrength(c: Candidate, r: Resume): { score: number; items: StrengthItem[] } {
  const fresher = c.experienceYears === 0 && r.jobs.length === 0;
  const jobsOk = r.jobs.length > 0 && r.jobs.every((j) => j.company.trim() && j.title.trim() && j.from);
  const items: StrengthItem[] = [
    { id: "photo", label: "Add a passport-style ID photo", done: !!r.photoDocId, weight: 10, step: 0 },
    { id: "headline", label: "Write a one-line headline", done: (r.headline ?? "").trim().length >= 10, weight: 5, step: 0 },
    { id: "notice", label: "Choose your notice period", done: !!r.noticePeriod, weight: 5, step: 0 },
    { id: "job", label: "Add your jobs", done: fresher || r.jobs.length > 0, weight: 15, step: 1 },
    { id: "jobinfo", label: "Fill company, title and joining month for every job", done: fresher || jobsOk, weight: 10, step: 1 },
    { id: "points", label: "Put at least 3 work points in your summary", done: splitSummary(r.summary).points.length >= 3, weight: 15, step: 3 },
    { id: "letters", label: "Attach a joining, experience or relieving letter", done: fresher || r.jobs.some((j) => Object.values(j.docIds).some(Boolean)), weight: 10, step: 1 },
    { id: "edu", label: "Add your education", done: r.education.length > 0, weight: 10, step: 2 },
    { id: "cert", label: "Upload a degree or certificate copy", done: r.education.some((e) => e.certDocId), weight: 5, step: 2 },
    { id: "skills", label: "Add your key skills and software", done: (r.competencies ?? []).length >= 3, weight: 5, step: 2 },
    { id: "certs", label: "List courses like Tally or GST", done: r.certifications.length > 0, weight: 5, step: 2 },
    { id: "summary", label: "Write your professional summary", done: splitSummary(r.summary).intro.trim().length >= 60, weight: 10, step: 3 },
    { id: "lang", label: "Add languages you speak", done: r.languages.length > 0, weight: 5, step: 3 },
  ];
  const total = items.reduce((a, i) => a + i.weight, 0);
  const got = items.reduce((a, i) => a + (i.done ? i.weight : 0), 0);
  return { score: Math.round((got / total) * 100), items };
}

export const strengthLabel = (s: number) => (s >= 90 ? "Excellent" : s >= 70 ? "Strong" : s >= 40 ? "Good start" : "Just started");

const SKILL_WORDS: Record<string, string> = {
  Tally: "Tally", Busy: "Busy", Excel: "Excel", GST: "GST", TDS: "TDS",
  "Book Closing": "month-end closing", Reconciliation: "reconciliations", "Entry Work": "day-to-day entries",
};
const list = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

/** The professional summary is stored as text: the first line is the opening paragraph,
 *  every line after it is one work point. All the work from every job lives here, so the
 *  Work experience section only lists company, position and dates. */
export function splitSummary(text?: string): { intro: string; points: string[] } {
  const lines = (text ?? "").split(/\r?\n/);
  // Not trimmed, so a space typed at the end of the paragraph stays while typing.
  const intro = lines[0] ?? "";
  return { intro, points: toPoints(lines.slice(1).join("\n")) };
}
export function joinSummary(intro: string, points: string[]): string {
  const ps = points.map((p) => p.trim()).filter(Boolean);
  const head = intro.replace(/\r?\n/g, " ");
  // An empty first line is kept when there are points, so the first point never becomes the paragraph.
  return ps.length ? [head, ...ps].join("\n") : head.trim() ? head : "";
}

/** Opening paragraph built from what the job seeker already filled in (or read from their PDF). */
export function draftSummary(c: Candidate, r: Resume): string {
  const skills = list([...c.skills.map((s) => SKILL_WORDS[s] ?? s), ...(r.competencies ?? []).slice(0, 3)]);
  const jobs = [...r.jobs].filter((j) => j.company.trim()).sort((a, b) => (b.from || "").localeCompare(a.from || ""));
  const current = jobs.find((j) => !j.to);
  const past = [...new Set(jobs.filter((j) => j !== current).map((j) => j.company.trim()))].slice(0, 3);
  const degree = r.education[0]?.degree;
  const role = c.role || "Accounts professional";
  const parts: string[] = [];
  if (c.experienceYears > 0) parts.push(`${role} with ${c.experienceYears} year${c.experienceYears === 1 ? "" : "s"} of experience${skills ? ` in ${skills}` : ""}${c.city ? `, based in ${c.city}` : ""}.`);
  else parts.push(`${degree ? `${degree} graduate` : "Fresher"} looking to start as ${/^[aeiou]/i.test(role) ? "an" : "a"} ${role}${skills ? `, skilled in ${skills}` : ""}.`);
  if (current) parts.push(`Currently working as ${current.title || role} at ${current.company}${past.length ? `, earlier with ${list(past)}` : ""}.`);
  else if (past.length) parts.push(`Has worked with ${list(past)}.`);
  if (degree && c.experienceYears > 0) parts.push(`Qualified ${degree}.`);
  parts.push(`Looking for a ${role} role${r.openToRelocate ? ", open to relocation" : ""}${r.noticePeriod === "Immediate joiner" ? " and can join immediately" : ""}.`);
  // "Arora Trading Co." at the end of a sentence must not end in "..".
  return parts.map((x) => x.replace(/\.{2,}$/, ".")).join(" ");
}

/** Full summary: opening paragraph plus the work points from every job (newest job first,
 *  no repeats, up to 10). Free and instant, no AI. The job seeker edits it after. */
export function buildSummary(c: Candidate, r: Resume): string {
  const jobs = [...r.jobs].sort((a, b) => (b.from || "").localeCompare(a.from || ""));
  const seen = new Set<string>();
  const points: string[] = [];
  for (const p of [...splitSummary(r.summary).points, ...jobs.flatMap((j) => toPoints(j.duties))]) {
    const k = p.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (k && !seen.has(k) && points.length < 10) { seen.add(k); points.push(p); }
  }
  return joinSummary(draftSummary(c, r), points);
}
