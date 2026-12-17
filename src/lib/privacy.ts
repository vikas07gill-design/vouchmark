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
