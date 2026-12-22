export const rupees = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
export const ago = (iso: string) => {
  const days = Math.floor((Date.now() - Date.parse(iso)) / 86400000);
  return days <= 0 ? "today" : days === 1 ? "yesterday" : days < 30 ? `${days} days ago` : new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
};
export const stageTone = (st?: string | null) => (st === "Joined" || st === "Offer accepted" ? "good" : st === "Not selected" || st === "Withdrawn" ? "plain" : "strong") as "good" | "plain" | "strong";
