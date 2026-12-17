import { ACTION_NAMES, applyAction, Denied, type ActionName, type Actions } from "@/lib/engine";
import { ctxFor, currentSession, fail, json, viewFor } from "@/server/api";
import { updateSession } from "@/server/auth";
import { mutate } from "@/server/storage";
import { deliver, eventMails } from "@/server/eventMail";
import type { DbState } from "@/lib/types";
import { chargeOf, NOT_OPEN, PAYABLE, upiOn } from "@/server/payments";

export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { name?: string; args?: unknown[]; nonce?: string };
  const name = body.name as ActionName;
  if (!ACTION_NAMES.includes(name) || !Array.isArray(body.args)) return fail("Unknown action.");
  if (!/^[a-z0-9]{6,16}$/.test(body.nonce ?? "")) return fail("Bad request.");
  if (JSON.stringify(body.args).length > 200_000) return fail("Too large.");
  let s = await currentSession();
  const ctx = await ctxFor(s, body.nonce!);
  // Anything that costs money never opens here: with UPI payments on it goes through /api/pay/start
  // and opens once the money is in; with UPI off it can't be bought at all (only free, e.g. a 100% code).
  const payable = s?.role !== "owner" && (PAYABLE as readonly string[]).includes(name);
  const upi = payable && (await upiOn());
  try {
    let prev: DbState | undefined;
    const res = await mutate((d) => {
      prev = d;
      const r = applyAction(d, ctx, name, body.args as Actions[typeof name]);
      if (payable && chargeOf(d, r.db) > 0) throw new Denied(upi ? "Please pay by UPI to continue. Refresh the page and try again." : NOT_OPEN);
      return r;
    });
    // Email the people involved (in the background, so the screen doesn't wait for the mail server).
    if (prev && res.db !== prev) {
      try { void deliver(eventMails(prev, res.db, name, body.args as unknown[], res.value)).catch((e) => console.error("event mail failed", e)); }
      catch (e) { console.error("event mail failed", e); }
    }
    // Signing up logs the new account in.
    if ((name === "createCandidate" || name === "createCompany") && typeof res.value === "string") {
      s = { role: name === "createCandidate" ? "candidate" : "company", id: res.value, exp: 0 };
      await updateSession({ role: s.role, id: s.id });
    }
    return json({ ok: true, value: res.value, view: await viewFor(s, res.db) });
  } catch (e) {
    if (e instanceof Denied) return json({ ok: false, error: e.message, view: await viewFor(s) }, 403);
    console.error("act failed", name, e);
    return fail("Something went wrong. Please try again.", 500);
  }
}
