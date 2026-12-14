import type { Candidate, Contact } from "./types";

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
