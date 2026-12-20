import { viewFor } from "@/server/api";
import { appSession, err, ok } from "@/server/v1";

export const dynamic = "force-dynamic";

/**
 * Jobs on the portal. Job seeker: open jobs from approved employers, plus whether you already applied.
 * Employer: your own job posts. Filters: ?q= (role, company, skill), ?city=.
 */
export async function GET(req: Request) {
  const s = await appSession();
  if (!s?.id) return err("Please log in.", 401);
  const v = await viewFor(s);
  const u = new URL(req.url);
  const q = (u.searchParams.get("q") ?? "").trim().toLowerCase();
  const city = (u.searchParams.get("city") ?? "").trim().toLowerCase();
  const applied = new Map(v.hirings.map((h) => [h.requirementId, h.stage]));
  const jobs = v.requirements
    .filter((r) => !q || [r.role, r.company, ...r.skills].some((x) => x.toLowerCase().includes(q)))
    .filter((r) => !city || r.city.toLowerCase().includes(city))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((r) => ({ ...r, applied: applied.has(r.id), stage: applied.get(r.id) ?? null }));
  return ok({ jobs });
}
