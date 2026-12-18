import { isIdDoc, type Candidate, type Contact, type DocMeta, type Resume } from "./types";
import { maskContacts } from "./hiring";

// What an employer is allowed to see. Contact is null unless this employer has
// an open unlock (₹299 verified / ₹99 unverified, 30 days) or hired them.
export type PublicCandidate = Omit<Candidate, "contact"> & {
  displayName: string;
  contact: Contact | null;
};

export function toPublic(c: Candidate, unlocked: boolean): PublicCandidate {
  const canSee = unlocked && !!c.contact.phone;
  const { contact, ...rest } = c;
  return {
    ...rest,
    contact: canSee ? contact : null,
    displayName: canSee
      ? contact.fullName
      : c.status === "Tested"
        ? `Verified ${c.role} · ${c.id.toUpperCase()}`
        : `Unverified ${c.role} · ${c.id.toUpperCase()}`,
  };
}

/** A document shared with this company and not yet past its end date. */
export const shareOpen = (m: DocMeta, companyId: string, today: string) => !!m.shares?.some((s) => s.companyId === companyId && s.until >= today);

/** Which documents an employer may see: the photo, anything shared with them, and (for an
 * unlocked verified profile) every document the job seeker hasn't marked private.
 * Aadhaar, PAN and other ID proofs are never opened by an unlock: only by an explicit share. */
export function companyCanSeeDoc(c: Candidate, m: DocMeta, companyId: string, unlocked: boolean, today: string) {
  return (m.kind === "photo" && m.id === c.resume?.photoDocId) || shareOpen(m, companyId, today) || (unlocked && c.status === "Tested" && !m.private && !isIdDoc(m.kind));
}

/** A salary slip checked by our team. */
export const salaryVerifiedOf = (c: Pick<Candidate, "salaryVerified" | "resume">) => c.salaryVerified ?? Object.values(c.resume?.docs ?? {}).some((m) => m.kind === "payslip" && m.verified);

const escapeRe = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Words in a candidate's own details that would tell a company who they are: their name and the
 * companies they worked at. Used to keep observation notes anonymous until a profile is unlocked. */
export function identifyingWords(c: Pick<Candidate, "contact" | "resume">): { names: string[]; employers: string[] } {
  const clean = (xs: (string | undefined)[], min: number) => [...new Set(xs.map((x) => (x ?? "").trim()).filter((x) => x.length >= min))];
  const full = c.contact?.fullName ?? "";
  return {
    names: clean([full, ...full.split(/\s+/)], 3),
    employers: clean([c.contact?.currentEmployer, ...(c.resume?.jobs ?? []).map((j) => j.company)], 3),
  };
}

export const EMPLOYER_HIDDEN = "[employer hidden until unlock]";

/** Observation notes as a company sees them before unlocking: no mobile number, email, name or employer. */
export function maskNotes(notes: string, c: Pick<Candidate, "contact" | "resume">): string {
  return hideWho(maskContacts(notes ?? ""), c);
}

/** Text without the candidate's name or the companies they worked at. */
function hideWho(t0: string, c: Pick<Candidate, "contact" | "resume">): string {
  let t = t0;
  const { names, employers } = identifyingWords(c);
  // Longest first, so "Sharma & Co" is hidden before "Sharma".
  const word = (x: string) => new RegExp(`(?<![\\w])${escapeRe(x)}(?![\\w])`, "gi");
  for (const e of employers.sort((a, b) => b.length - a.length)) t = t.replace(word(e), EMPLOYER_HIDDEN);
  for (const n of names.sort((a, b) => b.length - a.length))
    t = t.replace(word(n), (_m, at: number, all: string) => (/(^|[.!?]\s*)$/.test(all.slice(0, at)) ? "The candidate" : "the candidate"));
  // "Priya Sharma" becomes one mention, not "the candidate the candidate".
  t = t.replace(/\b(the candidate)(\s+the candidate)+/gi, "$1");
  return t;
}

/** A resume with any mobile number or email typed into its text hidden, for employers who haven't
 * unlocked the profile (resumes imported from a PDF often carry the contact line in the summary). */
export function maskResumeText<R extends Resume>(r: R): R {
  const m = maskContacts;
  return {
    ...r,
    summary: m(r.summary ?? ""),
    headline: r.headline && m(r.headline),
    noticePeriod: r.noticePeriod && m(r.noticePeriod),
    certifications: (r.certifications ?? []).map(m),
    languages: (r.languages ?? []).map(m),
    competencies: r.competencies?.map(m),
    education: (r.education ?? []).map((e) => ({ ...e, degree: m(e.degree), institute: m(e.institute), score: m(e.score) })),
    jobs: (r.jobs ?? []).map((j) => ({ ...j, company: m(j.company), title: m(j.title), duties: m(j.duties) })),
  };
}

/** A resume as a company sees it before unlocking: no contact details, and no employer names or the
 * person's name anywhere in it (past employers are easy to look up on LinkedIn). */
export function maskResumeForCompany<R extends Resume>(r: R, c: Pick<Candidate, "contact" | "resume">): R {
  const m = maskResumeText(r);
  const h = (x: string) => hideWho(x, c);
  return {
    ...m,
    summary: h(m.summary ?? ""),
    headline: m.headline && h(m.headline),
    certifications: (m.certifications ?? []).map(h),
    competencies: m.competencies?.map(h),
    jobs: (m.jobs ?? []).map((j) => ({ ...j, company: EMPLOYER_HIDDEN, title: h(j.title), duties: h(j.duties) })),
  };
}
