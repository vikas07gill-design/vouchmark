import { digitsOnly, fail, json, viewFor, currentSession } from "@/server/api";
import { checkOtp, startSession } from "@/server/auth";
import { loadState } from "@/server/storage";
import { digits10 } from "@/lib/format";

export async function POST(req: Request) {
  const { phone, email, code, side } = (await req.json().catch(() => ({}))) as { phone?: string; email?: string; code?: string; side?: string };
  const e = typeof email === "string" ? email.trim().toLowerCase() : "";
  const p = e ? "" : digitsOnly(phone);
  if (!(await checkOtp(e ? `email:${e}` : p, String(code ?? "").trim()))) {
    await new Promise((r) => setTimeout(r, 600));
    return fail("That code is wrong or has expired.", 401);
  }
  const db = await loadState();
  const role = side === "hire" ? "company" : "candidate";
  const same = (x: string) => x.trim().toLowerCase() === e;
  const account = role === "company"
    ? db.companies.find((c) => (e ? same(c.email) : digits10(c.phone) === p))
    : db.candidates.find((c) => (e ? same(c.contact.email) : digits10(c.contact.phone) === p));
  // No account yet: remember the verified number/email so the sign-up form can use it.
  const verified = e ? { email: e } : { phone: p };
  await startSession(account ? { role, id: account.id, ...verified } : { role, ...verified });
  return json({ ok: true, isNew: !account, view: await viewFor(await currentSession()) });
}
