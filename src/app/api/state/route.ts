import { currentSession, json, viewFor } from "@/server/api";
import { runDailyReminders } from "@/server/reminders";

export const dynamic = "force-dynamic";
export async function GET() {
  void runDailyReminders();
  return json(await viewFor(await currentSession()));
}
