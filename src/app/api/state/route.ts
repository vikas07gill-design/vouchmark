import { currentSession, json, viewFor } from "@/server/api";

export const dynamic = "force-dynamic";
export async function GET() {
  return json(await viewFor(await currentSession()));
}
