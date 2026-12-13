import { digitsOnly, fail, json, viewFor, currentSession } from "@/server/api";
import { checkOtp, startSession } from "@/server/auth";
import { loadState } from "@/server/storage";
import { digits10 } from "@/lib/format";

export async function POST(req: Request) {
  const { phone, code, side } = (await req.json().catch(() => ({}))) as { phone?: string; code?: string; side?: string };
  const p = digitsOnly(phone);
  if (!(await checkOtp(p, String(code ?? "").trim()))) {
    await new Promise((r) => setTimeout(r, 600));
    return fail("That code is wrong or has expired.", 401);
  }
  const db = await loadState();
  const role = side === "hire" ? "company" : "candidate";
  const account = role === "company"
    ? db.companies.find((c) => digits10(c.phone) === p)
    : db.candidates.find((c) => digits10(c.contact.phone) === p);
  // No account yet: remember the verified number so the sign-up form can use it.
  await startSession(account ? { role, id: account.id, phone: p } : { role, phone: p });
  return json({ ok: true, isNew: !account, view: await viewFor(await currentSession()) });
}
