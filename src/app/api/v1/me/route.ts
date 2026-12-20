import { viewFor } from "@/server/api";
import { runDailyReminders } from "@/server/reminders";
import { appSession, err, ok } from "@/server/v1";

export const dynamic = "force-dynamic";

/**
 * Everything this account may see, the same data the website gets: profile, jobs, applications (hirings),
 * shortlist, payments, courses, live sessions, notices. Job seekers never get employer phone/email;
 * employers get job seeker contacts only while an unlock is open.
 */
export async function GET() {
  const s = await appSession();
  if (!s) return err("Please log in.", 401);
  void runDailyReminders();
  return ok({ role: s.role ?? null, id: s.id ?? null, signupPending: !s.id, view: await viewFor(s) });
}
