import { companyAccess } from "@/lib/engine";
import { jobOpen } from "@/lib/focus";
import { todayISO } from "@/lib/format";
import { loadState } from "./storage";

/** A job as anyone may see it without logging in: no contact name, phone or ids of people. */
export type PublicJob = { id: string; company: string; city: string; role: string; slabId: string; skills: string[]; openings: number; urgency: string; createdAt: string; details: string };

/** Open jobs from approved employers with an active plan, newest first. */
export async function publicJobs(): Promise<PublicJob[]> {
  const d = await loadState();
  const live = new Set(d.companies.filter((c) => companyAccess(c, todayISO()) === "active").map((c) => c.id));
  return d.requirements
    .filter((r) => live.has(r.companyId) && jobOpen(r))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((r) => ({ id: r.id, company: r.company, city: r.city, role: r.role, slabId: r.slabId, skills: r.skills, openings: r.openings, urgency: r.urgency, createdAt: r.createdAt, details: r.details ?? "" }));
}
