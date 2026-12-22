/** A price as shown to people: "Free" when nothing is charged. */
export const priceTag = (n: number) => (n > 0 ? inr(n) : "Free");
export const inr = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
export const inrK = (n: number) => `₹${Math.round(n / 1000)}k`;
export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
export const todayISO = () => new Date().toISOString().slice(0, 10);

/** Public resume path. Uses a random code so profiles can't be opened one after another. */
export const sharePath = (c: { id: string; shareCode?: string; contact: { fullName: string } }) =>
  `/r/${c.contact.fullName.toLowerCase().split(" ")[0].replace(/[^a-z]/g, "")}-${c.shareCode ?? c.id}`;
export const newShareCode = () => Math.random().toString(36).slice(2, 8) + Math.random().toString(36).slice(2, 4);
export const digits10 = (s: string) => s.replace(/\D/g, "").slice(-10);

/** Splits job duties into separate points: one per line. Older text written as one
 *  paragraph is split at full stops or semicolons so it still reads point by point. */
export function toPoints(text?: string): string[] {
  if (!text) return [];
  const clean = (s: string) => s.replace(/^\s*(?:[-•*·]|\d+[.)])\s*/, "").trim();
  let parts = text.split(/\r?\n/).map(clean).filter(Boolean);
  if (parts.length === 1) parts = parts[0].split(/(?<=[a-z0-9%)]{3}[.;])\s+(?=[A-Z0-9])|;\s*/).map((s) => clean(s.replace(/[.;]$/, ""))).filter(Boolean);
  return parts;
}

/** Whole days since a job was posted (dates are stored as UTC YYYY-MM-DD). */
export function daysSince(iso: string, now = new Date()) {
  const posted = Date.parse(iso.slice(0, 10));
  if (Number.isNaN(posted)) return 0;
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.max(0, Math.floor((today - posted) / 86_400_000));
}

/** "Posted today", "Posted 3 days ago", "Posted 2 weeks ago", "Posted 30+ days ago". */
export function postedAgo(iso: string, now = new Date()) {
  const d = daysSince(iso, now);
  if (d === 0) return "Posted today";
  if (d === 1) return "Posted yesterday";
  if (d < 7) return `Posted ${d} days ago`;
  if (d < 30) { const w = Math.floor(d / 7); return `Posted ${w} week${w > 1 ? "s" : ""} ago`; }
  return "Posted 30+ days ago";
}
