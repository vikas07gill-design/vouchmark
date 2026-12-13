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
