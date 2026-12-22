// Daily email reminders: 7, 3 and 1 days before a due date, and on the day.
// Runs at most once a day, started by the first visit of the day (no cron needed on Hostinger).
import { BRAND, DOMAIN, FREE_NOW } from "@/lib/config";
import { addDays, unlockEnd } from "@/lib/engine";
import { todayISO } from "@/lib/format";
import { sendMail } from "./auth";
import { backend, getRecord, loadState, setRecord } from "./storage";

export type EmailLogEntry = { at: string; to: string; subject: string; sent: boolean };
const WHEN = [7, 3, 1, 0];
const inDays = (today: string, date: string) => Math.round((Date.parse(date) - Date.parse(today)) / 86400000);
const g = globalThis as unknown as { __gfReminders?: string };

export async function runDailyReminders(today = todayISO()) {
  if (g.__gfReminders === today) return;
  g.__gfReminders = today;
  try {
    if (await getRecord("reminder", today)) return;
    await setRecord("reminder", today, { startedAt: new Date().toISOString() });
    const d = await loadState();
    const mails: { to: string; subject: string; text: string }[] = [];
    const link = `https://${DOMAIN}`;
    const when = (n: number) => (n === 0 ? "today" : n === 1 ? "tomorrow" : `in ${n} days`);

    for (const co of d.companies.filter((c) => c.approved && c.email)) {
      const sub = co.subscription;
      if (!FREE_NOW && sub && (sub.amount > 0 || sub.coupon)) { // free months from a 100% coupon get reminders too
        const n = inDays(today, sub.end);
        if (WHEN.includes(n)) mails.push({ to: co.email, subject: `Your ${BRAND} browsing plan ends ${when(n)}`, text: `Hello ${co.contactName || co.name},\n\nYour browsing plan ends on ${sub.end}. Renew on the Billing page to keep browsing and unlocking profiles:\n${link}/employer/billing-and-unlocks\n\n${BRAND}` });
      }
      for (const p of d.payments.filter((x) => x.companyId === co.id && !x.paidAt)) {
        const n = inDays(today, p.dueDate);
        if (WHEN.includes(n)) mails.push({ to: co.email, subject: `${p.kind} of ₹${p.amount.toLocaleString("en-IN")} is due ${when(n)}`, text: `Hello ${co.contactName || co.name},\n\n${p.kind}: ${p.note}\nAmount: ₹${p.amount.toLocaleString("en-IN")}\nDue: ${p.dueDate}\n\nInvoice: ${link}/invoice/${p.id}\n\n${BRAND}` });
      }
      for (const s of d.shortlist.filter((x) => x.companyId === co.id && x.status === "Unlocked")) {
        const end = unlockEnd(s), n = inDays(today, end);
        if (n === 1 || n === 0) {
          const c = d.candidates.find((x) => x.id === s.candidateId);
          mails.push({ to: co.email, subject: `Contact unlock for ${c?.contact.fullName ?? s.candidateId} ends ${when(n)}`, text: `The 30-day unlock ends on ${end}. Unlock again from the profile if you still need the contact:\n${link}/talent/${s.candidateId}\n\n${BRAND}` });
        }
      }
    }
    for (const c of d.candidates.filter((x) => x.contact.email)) {
      if (c.slot && c.status === "Pending Review") {
        const n = inDays(today, c.slot.date);
        if (n === 1 || n === 0) mails.push({ to: c.contact.email, subject: `Your ${BRAND} skill interview is ${when(n)} at ${c.slot.time}`, text: `Hello ${c.contact.fullName},\n\nYour live skill interview is on ${c.slot.date} at ${c.slot.time}. Keep the tools you use for your job and a stable internet connection ready.\n\n${link}/candidate/dashboard\n\n${BRAND}` });
      }
    }
    const b = await backend();
    let i = 0;
    for (const m of mails) {
      const sent = await sendMail(m.to, m.subject, m.text, BRAND);
      const e: EmailLogEntry = { at: new Date().toISOString(), to: m.to, subject: m.subject, sent };
      await b.put([{ kind: "emaillog", id: `${today}-${String(i++).padStart(4, "0")}`, data: JSON.stringify(e) }]);
    }
    // keep about 60 days of log
    const old = (await b.all(["emaillog"])).filter((r) => r.id.slice(0, 10) < addDays(today, -60));
    if (old.length) await b.del(old.map((r) => ({ kind: "emaillog", id: r.id })));
  } catch (e) {
    console.error("reminders failed", (e as Error).message);
  }
}

export async function emailLog(limit = 50): Promise<EmailLogEntry[]> {
  const rows = await (await backend()).all(["emaillog"]);
  return rows.sort((a, b) => b.id.localeCompare(a.id)).slice(0, limit).map((r) => JSON.parse(r.data) as EmailLogEntry);
}
