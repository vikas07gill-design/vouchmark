import { fail, json } from "@/server/api";
import { loadState } from "@/server/storage";
import { publicResume } from "@/lib/view";

export async function GET(_: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const c = publicResume(await loadState(), code);
  return c ? json({ ok: true, candidate: c }) : fail("Not found", 404);
}
