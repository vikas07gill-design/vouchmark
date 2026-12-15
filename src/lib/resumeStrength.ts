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
    { id: "points", label: "Give every job at least 3 work points", done: fresher || (r.jobs.length > 0 && r.jobs.every((j) => toPoints(j.duties).length >= 3)), weight: 15, step: 1 },
    { id: "letters", label: "Attach a joining, experience or relieving letter", done: fresher || r.jobs.some((j) => Object.values(j.docIds).some(Boolean)), weight: 10, step: 1 },
    { id: "edu", label: "Add your education", done: r.education.length > 0, weight: 10, step: 2 },
    { id: "cert", label: "Upload a degree or certificate copy", done: r.education.some((e) => e.certDocId), weight: 5, step: 2 },
    { id: "skills", label: "Add your key skills and software", done: (r.competencies ?? []).length >= 3, weight: 5, step: 2 },
    { id: "certs", label: "List courses like Tally or GST", done: r.certifications.length > 0, weight: 5, step: 2 },
    { id: "summary", label: "Write a 2-line summary", done: r.summary.trim().length >= 60, weight: 10, step: 3 },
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

/** A ready summary built from what the job seeker already filled in. They can edit it after. */
export function draftSummary(c: Candidate, r: Resume): string {
  const skills = list(c.skills.map((s) => SKILL_WORDS[s] ?? s));
  const current = [...r.jobs].filter((j) => !j.to).sort((a, b) => b.from.localeCompare(a.from))[0];
  const degree = r.education[0]?.degree;
  const role = c.role || "Accounts professional";
  const parts: string[] = [];
  if (c.experienceYears > 0) parts.push(`${role} with ${c.experienceYears} year${c.experienceYears === 1 ? "" : "s"} of experience${skills ? ` in ${skills}` : ""}.`);
  else parts.push(`${degree ? `${degree} graduate` : "Fresher"} looking to start as ${/^[aeiou]/i.test(role) ? "an" : "a"} ${role}${skills ? `, skilled in ${skills}` : ""}.`);
  if (current?.company) parts.push(`Currently working as ${current.title || role} at ${current.company}.`);
  if (r.noticePeriod === "Immediate joiner") parts.push("Available to join immediately.");
  return parts.join(" ");
}
