import type { Candidate, Contact } from "./types";

// What an employer is allowed to see. Contact is null unless the profile is
// Tested AND unlocked by this employer. Untested profiles never carry contact.
export type PublicCandidate = Omit<Candidate, "contact"> & {
  displayName: string;
  contact: Contact | null;
};

export function toPublic(c: Candidate, unlocked: boolean): PublicCandidate {
  const canSee = c.status === "Tested" && unlocked;
  const { contact, ...rest } = c;
  return {
    ...rest,
    contact: canSee ? contact : null,
    displayName: canSee
      ? contact.fullName
      : c.status === "Tested"
        ? `Verified ${c.role} · ${c.id.toUpperCase()}`
        : `Candidate ${c.id.toUpperCase()}`,
  };
}
