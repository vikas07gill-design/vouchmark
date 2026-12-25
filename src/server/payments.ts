import { applyAction, Denied, type ActionName, type Actions } from "@/lib/engine";
import { BRAND } from "@/lib/config";
import type { DbState, PayRequest, Payment, UpiSetting } from "@/lib/types";
import { sendMail, type SessionRec } from "./auth";
import { ctxFor } from "./api";
import { deliver, eventMails, OWNER } from "./eventMail";
import { getRecord, listRecords, loadState, mutate, setRecord, withLock } from "./storage";

// Payments go straight to the owner's own UPI ID (no gateway, no fee).
// The customer pays, types the UPI reference number (UTR), and access opens once the
// owner uploads a bank statement that shows that UTR (or presses Approve).

/** Actions that cost money. "payInvoice" settles an invoice that is already raised (e.g. a joining fee). */
export const PAYABLE = ["buyPlan", "unlock", "acceptApplication", "enroll", "toggleSeminar", "payInvoice"] as const;
export type PayableName = (typeof PAYABLE)[number];

/** Said when someone tries to buy while UPI payments are switched off: nothing paid opens without payment. */
export const NOT_OPEN = "Payments are not open yet, so this can't be bought right now. Please write to support@careerchinta.com and we'll help you.";

const NO_UPI: UpiSetting = { upiId: "", payee: "", on: false };
export const upiSetting = async () => ({ ...NO_UPI, ...(await getRecord<UpiSetting>("setting", "upi_pay")) });
/** UPI payments are switched on: paid actions wait for the money instead of opening at once. */
export const upiOn = async () => { const u = await upiSetting(); return u.on && !!u.upiId; };

/** Rupees an action charges: the paid invoices it adds. */
export const chargeOf = (prev: DbState, next: DbState) => {
  const old = new Set(prev.payments.map((p) => p.id));
  return next.payments.filter((p) => !old.has(p.id) && p.paidAt).reduce((n, p) => n + p.amount, 0);
};

const rnd = (n: number, abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789") => Array.from({ length: n }, () => abc[Math.floor(Math.random() * abc.length)]).join("");
const nowISO = () => new Date().toISOString();

export const allRequests = async () => (await listRecords<PayRequest>("payreq")).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
const save = (r: PayRequest) => setRecord("payreq", r.id, r);

/** An invoice this person may pay: their own and still unpaid. */
function ownInvoice(d: DbState, s: SessionRec, pid: unknown): Payment {
  const p = d.payments.find((y) => y.id === pid);
  const mine = p && ((s.role === "company" && p.companyId === s.id) || (s.role === "candidate" && p.candidateId === s.id));
  if (!p || !mine) throw new Denied("Invoice not found.");
  if (p.paidAt) throw new Denied("This invoice is already paid.");
  return p;
}

const whoOf = (d: DbState, s: SessionRec) =>
  s.role === "company" ? d.companies.find((c) => c.id === s.id)?.name ?? s.id! : d.candidates.find((c) => c.id === s.id)?.contact.fullName || s.id!;
const emailOf = (d: DbState, r: PayRequest) =>
  r.role === "company" ? d.companies.find((c) => c.id === r.accountId)?.email : d.candidates.find((c) => c.id === r.accountId)?.contact.email;

/**
 * Price the action exactly as the server would run it. Free (e.g. a 100% coupon) runs at once;
 * otherwise a UPI payment request is opened (or the open one for the same thing is returned).
 */
export async function startUpiPayment(s: SessionRec, name: PayableName, args: unknown[]): Promise<{ free: true } | { free: false; request: PayRequest }> {
  if (!s.id || (s.role !== "company" && s.role !== "candidate")) throw new Denied("Please log in first.");
  const d = await loadState();
  const q = await quoteOn(d, s, name, args);
  const { amount, description } = q;
  if (amount <= 0) return { free: true };
  const same = (await allRequests()).find((r) => r.accountId === s.id && r.role === s.role && r.name === name && JSON.stringify(r.args) === JSON.stringify(args) && (r.status === "awaiting" || r.status === "submitted"));
  if (same && same.amount === amount) return { free: false, request: same };
  const request: PayRequest = {
    id: `pr${Date.now().toString(36)}${rnd(4).toLowerCase()}`, ref: `CC${rnd(6)}`, name, args, role: s.role, accountId: s.id,
    who: whoOf(d, s), amount, description: description.slice(0, 250), createdAt: nowISO(), status: "awaiting",
  };
  if (same) await save({ ...same, status: "rejected", decidedAt: nowISO(), note: "Price changed; a new payment request replaced this one." });
  await save(request);
  return { free: false, request };
}

/** What a purchase will cost, line by line, exactly as the server will charge it. Nothing is saved. */
export type Quote = {
  /** False: this step costs nothing (e.g. already unlocked, leaving a session). */
  charge: boolean;
  amount: number;
  description: string;
  listPrice: number;
  discount: number;
  couponCode?: string;
  tax?: Payment["tax"];
};

async function quoteOn(d: DbState, s: SessionRec, name: PayableName, args: unknown[]): Promise<Quote> {
  let fresh: Payment[];
  if (name === "payInvoice") {
    const p = ownInvoice(d, s, args[0]);
    // The owner's "invoice paid" step, run on a copy: it checks the code against the invoice's own company / job seeker.
    const r = applyAction(d, await ctxFor({ role: "owner", exp: 0 }, rnd(8, "abcdefghijkmnpqrstuvwxyz23456789")), "markPaid", [p.id, args[1] as string | undefined]);
    fresh = r.db.payments.filter((y) => y.id === p.id).map((y) => ({ ...y, note: `${p.kind}: ${y.note}` }));
  } else {
    const r = applyAction(d, await ctxFor(s, rnd(8, "abcdefghijkmnpqrstuvwxyz23456789")), name, args as Actions[typeof name]);
    const old = new Set(d.payments.map((p) => p.id));
    fresh = r.db.payments.filter((p) => !old.has(p.id) && p.paidAt);
  }
  const amount = fresh.reduce((n, p) => n + p.amount, 0);
  const one = fresh.length === 1 ? fresh[0] : undefined;
  return {
    charge: fresh.length > 0,
    amount,
    description: fresh.map((p) => p.note).join("; ") || name,
    listPrice: one ? one.listPrice ?? one.amount : amount,
    discount: one?.discount ?? 0,
    couponCode: one?.couponCode,
    tax: one?.tax,
  };
}

/** Price a purchase for the checkout screen. A bad code or a step that isn't allowed is refused with its reason. */
export async function quotePurchase(s: SessionRec, name: PayableName, args: unknown[]): Promise<Quote> {
  if (!s.id || (s.role !== "company" && s.role !== "candidate")) throw new Denied("Please log in first.");
  return quoteOn(await loadState(), s, name, args);
}

/** UPI reference numbers are 12 digits; bank transfers (IMPS/NEFT) can have letters too. */
export const normUtr = (v: unknown) => (typeof v === "string" ? v.toUpperCase().replace(/[^0-9A-Z]/g, "") : "");

export async function submitUtr(s: SessionRec, id: string, raw: unknown): Promise<PayRequest> {
  const utr = normUtr(raw);
  if (!/^[0-9A-Z]{12,22}$/.test(utr)) throw new Denied("Enter the UPI reference number (UTR) from your payment app. It is usually 12 digits.");
  // Check and claim the UTR as one step, so one transfer can never be claimed for two requests.
  const { r, next } = await withLock(async () => {
    const all = await allRequests();
    const r = all.find((x) => x.id === id && x.accountId === s.id && x.role === s.role);
    if (!r) throw new Denied("Payment not found.");
    if (r.status === "approved") return { r, next: r };
    if (r.status === "rejected" || r.status === "failed") throw new Denied("This payment request is closed. Please start again.");
    if (all.some((x) => x.id !== id && x.utr === utr && x.status !== "rejected")) throw new Denied("This UPI reference number is already used for another payment.");
    const next: PayRequest = { ...r, utr, status: "submitted", submittedAt: nowISO() };
    await save(next);
    return { r, next };
  });
  if (next === r) return r;
  void deliver([{ to: OWNER, subject: `UPI payment to check: ₹${r.amount} from ${r.who}`,
    text: `${r.who} says they paid ₹${r.amount} by UPI for: ${r.description}\nUTR: ${utr}  ·  Note code: ${r.ref}\n\nUpload your bank statement on the owner dashboard (Payments tab) and it opens automatically, or press Approve once you see the money.` }]).catch(() => undefined);
  return next;
}

/**
 * Owner: note the bank reference (UTR, IMPS/NEFT ref) of a payment yourself, e.g. when the customer
 * paid but didn't type it, or paid an invoice by bank transfer. The statement upload then matches it.
 * With invoiceId, a request is opened for that unpaid invoice (or the open one is updated).
 */
export async function ownerSetRef(opts: { id?: string; invoiceId?: string }, raw: unknown): Promise<PayRequest> {
  const utr = normUtr(raw);
  if (!/^[0-9A-Z]{6,30}$/.test(utr)) throw new Denied("Enter the bank reference: the UTR or transaction ID shown in your bank statement (6 to 30 letters or digits).");
  const d = opts.invoiceId ? await loadState() : undefined;
  return withLock(async () => {
    const all = await allRequests();
    let r: PayRequest | undefined;
    if (opts.invoiceId) {
      const p = d!.payments.find((y) => y.id === opts.invoiceId);
      if (!p) throw new Denied("Invoice not found.");
      if (p.paidAt) throw new Denied("This invoice is already paid.");
      const role = p.candidateId ? "candidate" as const : "company" as const;
      const accountId = p.candidateId ?? p.companyId;
      r = all.find((x) => x.name === "payInvoice" && x.args[0] === p.id && (x.status === "awaiting" || x.status === "submitted"))
        ?? { id: `pr${Date.now().toString(36)}${rnd(4).toLowerCase()}`, ref: `CC${rnd(6)}`, name: "payInvoice", args: [p.id], role, accountId,
          who: whoOf(d!, { role, id: accountId, exp: 0 }), amount: p.amount, description: `${p.kind}: ${p.note}`.slice(0, 250), createdAt: nowISO(), status: "awaiting" };
    } else {
      r = all.find((x) => x.id === opts.id);
      if (!r) throw new Denied("Payment not found.");
      if (r.status === "approved") throw new Denied("This payment is already received.");
    }
    if (all.some((x) => x.id !== r!.id && x.utr === utr && x.status !== "rejected")) throw new Denied("This reference is already used for another payment.");
    const next: PayRequest = { ...r, utr, status: "submitted", submittedAt: nowISO(), note: "Reference added by owner" };
    await save(next);
    return next;
  });
}

/** Money is in: run the action it paid for (once) and mark its invoice as paid by UPI. */
export async function approveRequest(id: string, by: "statement" | "owner"): Promise<{ ok: boolean; error?: string }> {
  const r = (await allRequests()).find((x) => x.id === id);
  if (!r) return { ok: false, error: "Payment not found." };
  if (r.status === "approved") return { ok: true };
  if (r.status === "rejected") return { ok: false, error: "This payment was rejected." };
  const invoice = r.name === "payInvoice";
  const name = (invoice ? "markPaid" : r.name) as ActionName;
  const args = invoice ? [r.args[0], r.args[1]] : r.args;
  const ctx = await ctxFor(invoice ? { role: "owner", exp: 0 } : { role: r.role, id: r.accountId, exp: 0 }, rnd(8, "abcdefghijkmnpqrstuvwxyz23456789"));
  ctx.couponAsOf = r.createdAt.slice(0, 10); // a code that was valid when they paid still counts
  const via = { method: "UPI" as const, utr: r.utr ?? "", requestId: r.id };
  let failed = "";
  let prev: DbState | undefined;
  let value: unknown;
  const res = await mutate((d) => {
    prev = d;
    if (d.payments.some((p) => p.paidVia?.requestId === r.id)) return { db: d }; // already done
    try {
      const out = applyAction(d, ctx, name, args as Actions[typeof name]);
      value = out.value;
      const old = new Set(d.payments.map((p) => p.id));
      const fresh = out.db.payments.filter((p) => !old.has(p.id) && p.paidAt);
      const tag = (p: Payment): Payment =>
        invoice ? (p.id === args[0] ? { ...p, paidAt: p.paidAt ?? ctx.today, paidVia: via } : p)
          : fresh.includes(p) ? { ...p, paidVia: via, ...(fresh.length === 1 ? { amount: r.amount } : {}) } : p;
      return { db: { ...out.db, payments: out.db.payments.map(tag) } };
    } catch (e) {
      failed = e instanceof Error ? e.message : String(e);
      return { db: d };
    }
  });
  if (failed) {
    await save({ ...r, status: "failed", decidedAt: nowISO(), decidedBy: by, note: failed });
    return { ok: false, error: `Money received, but "${r.description}" could not be opened: ${failed}` };
  }
  await save({ ...r, status: "approved", decidedAt: nowISO(), decidedBy: by });
  if (prev && res.db !== prev) {
    try { void deliver(eventMails(prev, res.db, name, args, value)).catch((e) => console.error("event mail failed", e)); }
    catch (e) { console.error("event mail failed", e); }
  }
  return { ok: true };
}

export async function rejectRequest(id: string, note: string) {
  const r = (await allRequests()).find((x) => x.id === id);
  if (!r || r.status === "approved") return;
  await save({ ...r, status: "rejected", decidedAt: nowISO(), decidedBy: "owner", note: note.slice(0, 300) });
  const to = emailOf(await loadState(), r);
  if (to) void sendMail(to, `${BRAND}: we could not find your payment of ₹${r.amount}`,
    `We could not find your UPI payment of ₹${r.amount} for: ${r.description}${r.utr ? ` (UTR ${r.utr})` : ""}.${note ? `\n\nNote from our team: ${note}` : ""}\n\nIf money left your account, reply to this email with a screenshot of the payment and we will sort it out.`, BRAND).catch(() => undefined);
}

/** Amount as it may appear in a statement: 1000, 1,000, 1000.00, 1,000.00 */
const amountForms = (n: number) => {
  const plain = String(Math.round(n));
  const grouped = Math.round(n).toLocaleString("en-IN");
  return [`${plain}.00`, `${grouped}.00`, grouped, plain];
};

/** Money amounts written with paise on a statement row (1.00, 1,000.00). */
const moneyOn = (row: string) => [...row.matchAll(/(?:^|[^0-9.,])(\d{1,3}(?:,\d{2,3})*|\d+)\.(\d{2})(?![0-9])/g)].map((m) => Number(m[1].replace(/,/g, "") + "." + m[2]));
/**
 * The payer can type anything in the UPI note, e.g. "1000" on a ₹1 transfer, and the note shows on the
 * statement row. So a row that also has a smaller non-zero amount on it (the real credit) is not
 * approved by itself: the owner looks at it. The balance column is never smaller than the credit.
 */
const smallerAmountOn = (row: string, amount: number) => moneyOn(row).some((v) => v > 0 && v < amount - 0.001);

export type StatementResult = {
  approved: { id: string; who: string; amount: number; utr: string }[];
  needsLook: { id: string; who: string; amount: number; utr: string; why: string }[];
  waiting: number;
};

/**
 * Look for every submitted UTR (or the note code) in the statement text.
 * Found with the right amount nearby: approved at once. Found without the amount: left for the owner.
 */
export async function matchStatement(text: string): Promise<StatementResult> {
  // One transaction per line: CSV rows, or PDF table rows (same height on the page).
  const lines = text.toUpperCase().split(/\r?\n/).map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);
  const squeezed = lines.map((l) => l.replace(/ /g, ""));
  const out: StatementResult = { approved: [], needsLook: [], waiting: 0 };
  for (const r of await allRequests()) {
    if (r.status !== "submitted" && r.status !== "awaiting") continue;
    const keys = [r.utr, r.ref].filter((k): k is string => !!k);
    const rows = lines.filter((_, i) => keys.some((k) => squeezed[i].includes(k)));
    if (!rows.length) { out.waiting++; continue; }
    const key = keys.find((k) => rows.some((l) => l.replace(/ /g, "").includes(k)))!;
    // The amount must be on the same transaction row as the reference.
    const amountOk = rows.some((row) => amountForms(r.amount).some((f) => new RegExp(`(^|[^0-9.,])${f.replace(/[.,]/g, "\\$&")}([^0-9]|$)`).test(row)) && !smallerAmountOn(row, r.amount));
    const utr = r.utr ?? key;
    if (!amountOk) { out.needsLook.push({ id: r.id, who: r.who, amount: r.amount, utr, why: "Reference found, but the amount on that row is different" }); continue; }
    if (!r.utr) await save({ ...r, utr: key, status: "submitted", submittedAt: nowISO() });
    const res = await approveRequest(r.id, "statement");
    if (res.ok) out.approved.push({ id: r.id, who: r.who, amount: r.amount, utr });
    else out.needsLook.push({ id: r.id, who: r.who, amount: r.amount, utr, why: res.error ?? "Could not open" });
  }
  return out;
}
