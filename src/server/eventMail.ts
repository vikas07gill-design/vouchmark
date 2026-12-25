// Emails for things that happen on the platform. After each action we compare the data
// before and after, and email the people involved. Every email is also written to the
// owner's email log (sent or not), so nothing is lost while SMTP is down.
import type { DbState, Hiring } from "@/lib/types";
import type { ActionName } from "@/lib/engine";
import { BRAND, COUPON_VALUE, DOMAIN, LEGAL, FREE_NOW } from "@/lib/config";
import { DOC_LABELS } from "@/lib/types";
import { jobOpen } from "@/lib/focus";
import { sendMail } from "./auth";
import { backend, getRecord } from "./storage";
import type { EmailLogEntry } from "./reminders";

type Mail = { to: string; subject: string; text: string };
const site = `https://${DOMAIN}`;
const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
/** Stands for the owner in a mail's "to"; deliver() swaps in the owner's alert addresses. */
export const OWNER = "owner";
export const ALERT_EMAILS_KEY = "alert_emails";
/** Where owner alerts go: the addresses saved in Settings, else OWNER_EMAIL in Hostinger, else the support inbox. */
export async function alertEmails(): Promise<string[]> {
  const saved = (await getRecord<string[]>("setting", ALERT_EMAILS_KEY)) ?? [];
  return saved.length ? saved : [process.env.OWNER_EMAIL || LEGAL.email];
}

export function eventMails(prev: DbState, next: DbState, name: ActionName, args: unknown[], value: unknown): Mail[] {
  const out: Mail[] = [];
  const cand = (id: string) => next.candidates.find((c) => c.id === id);
  const comp = (id: string) => next.companies.find((c) => c.id === id);
  const hi = (n?: string) => `Hello ${n || "there"},\n\n`;
  const sig = `\n\nTeam ${BRAND}`;

  // 1) Hiring-card emails (applied, unlocked, slots, confirmed, result, offer, joined, messages...).
  const before = new Map<string, Hiring>(prev.hirings.map((h) => [h.id, h]));
  for (const h of next.hirings) {
    const old = new Set((before.get(h.id)?.emails ?? []).map((m) => m.id));
    for (const m of h.emails.filter((e) => !old.has(e.id))) {
      const c = cand(h.candidateId), co = comp(h.companyId);
      const to = m.to === "candidate" ? c?.contact.email : co?.email;
      const link = m.to === "candidate" ? `${site}/candidate/hiring/${h.id}` : `${site}/employer/hiring/${h.id}`;
      const body = m.to === "company" ? m.body.replaceAll(`${site}/candidate/hiring/`, `${site}/employer/hiring/`) : m.body;
      if (to) out.push({ to, subject: m.subject, text: body.includes(link) ? body : `${body}\n\nOpen the hiring card: ${link}` });
    }
  }

  // 2) Everything else, by action.
  const a = args;
  switch (name) {
    case "createCandidate": {
      const c = cand(String(value));
      if (c?.contact.email) out.push({ to: c.contact.email, subject: `Welcome to ${BRAND}`, text: `${hi(c.contact.fullName)}Your profile is ready. Next step: book your free skill interview to earn a badge, so companies see you as verified.\n\n${site}/candidate/dashboard${sig}` });
      if (c) out.push({ to: OWNER, subject: `New job seeker: ${c.contact.fullName}`, text: `${c.contact.fullName}, ${c.role}, ${c.city}, ${c.experienceYears} yrs. Phone: ${c.contact.phone}, email: ${c.contact.email || "not given"}.\n\n${site}/admin?s=people` });
      break;
    }
    case "createCompany": {
      const co = comp(String(value));
      if (co?.email) out.push({ to: co.email, subject: `Welcome to ${BRAND}: account under review`, text: `${hi(co.contactName || co.name)}Thanks for signing up ${co.name}. We check every company before it can browse profiles. You'll get an email as soon as it's approved, usually within one working day.${sig}` });
      if (co) out.push({ to: OWNER, subject: `Company waiting for approval: ${co.name}`, text: `${co.name}, ${co.city}. Contact: ${co.contactName}, ${co.phone}, ${co.email}. GST: ${co.gst || "not given"}.\n\nApprove it on ${site}/admin` });
      break;
    }
    case "addRequirement": {
      const had = new Set(prev.requirements.map((r) => r.id));
      for (const r of next.requirements.filter((x) => !had.has(x.id)))
        out.push({ to: OWNER, subject: `New job post: ${r.role} at ${r.company}`, text: `${r.company} posted a job: ${r.role}, ${r.city}, ${r.openings} opening${r.openings > 1 ? "s" : ""}, ${r.urgency.toLowerCase()}. Contact: ${r.contactName || "not given"}, ${r.phone || "no phone"}.${jobOpen(r) ? "" : "\n\nJob seekers can't see this post, because it is outside the fields or area the site covers now."}\n\n${site}/admin?s=hiring&t=jobs` });
      break;
    }
    case "approveCompany": {
      const co = comp(String(a[0]));
      const was = prev.companies.find((c) => c.id === a[0]);
      if (co?.email && co.approved && !was?.approved) out.push({ to: co.email, subject: `${co.name} is approved on ${BRAND}`, text: `${hi(co.contactName || co.name)}Your company is approved. You can now post jobs for free:\n${site}/employer/post${FREE_NOW ? `\n\nSearching all profiles and opening contacts is free right now too:\n${site}/talent` : `\n\nTo search all profiles yourself, start the browsing plan on the Billing page:\n${site}/employer/billing-and-unlocks`}${sig}` });
      break;
    }
    case "bookSlot": {
      const c = cand(String(a[0]));
      const was = prev.candidates.find((x) => x.id === a[0]);
      if (c?.slot && c.status === "Pending Review" && (was?.slot?.date !== c.slot.date || was?.slot?.time !== c.slot.time)) {
        if (c.contact.email) out.push({ to: c.contact.email, subject: `Skill interview booked: ${c.slot.date} at ${c.slot.time}`, text: `${hi(c.contact.fullName)}Your live skill interview is booked for ${c.slot.date} at ${c.slot.time}. Keep the tools you use for your job and a stable internet connection ready. We'll remind you a day before.\n\n${site}/candidate/dashboard${sig}` });
        out.push({ to: OWNER, subject: `Interview booked: ${c.contact.fullName}, ${c.slot.date} ${c.slot.time}`, text: `${c.contact.fullName} (${c.role}, ${c.city}) booked a skill interview.\n\n${site}/admin/evaluate` });
      }
      break;
    }
    case "publishEvaluation": {
      const c = cand(String(a[0]));
      if (c?.contact.email && c.evaluation) out.push({ to: c.contact.email, subject: `You earned the ${c.evaluation.tier} badge on ${BRAND}`, text: `${hi(c.contact.fullName)}Your skill interview result is out: ${c.evaluation.tier} badge. Your profile now shows as verified to companies.${c.evaluation.notes ? `\n\nWhat our evaluator noted:\n"${c.evaluation.notes.length > 400 ? `${c.evaluation.notes.slice(0, 400).trimEnd()}…` : c.evaluation.notes}"` : ""}${c.gaps.length ? " We also suggested short courses to close your skill gaps." : ""}\n\n${site}/candidate/dashboard${sig}` });
      break;
    }
    case "updateCandidate": {
      // Owner checked a document.
      const c = cand(String(a[0]));
      const was = prev.candidates.find((x) => x.id === a[0]);
      if (!c?.contact.email) break;
      for (const m of Object.values(c.resume?.docs ?? {}))
        if (m.verified && !was?.resume?.docs[m.id]?.verified)
          out.push({ to: c.contact.email, subject: `Your ${DOC_LABELS[m.kind].toLowerCase()} is verified`, text: `${hi(c.contact.fullName)}Our team checked "${m.name}" and marked it verified.${m.kind === "payslip" ? ' Companies now see "Payslip verified" on your profile.' : ""}\n\n${site}/candidate/documents${sig}` });
      break;
    }
    case "buyPlan": {
      const p = next.payments.find((x) => !prev.payments.some((y) => y.id === x.id) && x.kind === "Subscription");
      const co = p && comp(p.companyId);
      if (co?.email && p) out.push({ to: co.email, subject: `Receipt: browsing plan ${inr(p.amount)}`, text: `${hi(co.contactName || co.name)}${p.note}.\n\nInvoice: ${site}/invoice/${p.id}${sig}` });
      break;
    }
    case "unlock":
    case "acceptApplication": {
      for (const p of next.payments.filter((x) => !prev.payments.some((y) => y.id === x.id) && x.kind === "Unlock")) {
        const co = comp(p.companyId);
        if (co?.email) out.push({ to: co.email, subject: `Receipt: contact unlock ${inr(p.amount)}`, text: `${hi(co.contactName || co.name)}${p.note}.\n\nInvoice: ${site}/invoice/${p.id}${sig}` });
      }
      break;
    }
    case "reportJoined": {
      const h = next.hirings.find((x) => x.id === a[0]);
      const was = prev.hirings.find((x) => x.id === a[0]);
      if (!h?.joinClaim || was?.joinClaim?.status === h.joinClaim.status) break;
      const c = cand(h.candidateId), co = comp(h.companyId);
      if (h.joinClaim.status === "Submitted" && co?.email) out.push({ to: co.email, subject: `Please confirm: ${c?.contact.fullName} says they joined`, text: `${hi(co.contactName || co.name)}${c?.contact.fullName} reported joining as ${h.joinClaim.designation} on ${h.joinClaim.joiningDate}. Please confirm or reject on the hiring card.\n\n${site}/employer/hiring/${h.id}${sig}` });
      out.push({ to: OWNER, subject: `"I Joined": ${c?.contact.fullName} at ${h.company}`, text: `Status: ${h.joinClaim.status}. ${site}/admin` });
      break;
    }
    case "rejectJoinClaim": {
      const h = next.hirings.find((x) => x.id === a[0]);
      const c = h && cand(h.candidateId);
      if (h && c?.contact.email) out.push({ to: c.contact.email, subject: `${h.company} did not confirm your joining`, text: `${hi(c.contact.fullName)}${h.company} did not confirm your joining${h.joinClaim?.note ? `: "${h.joinClaim.note}"` : "."} If this is a mistake, reply to this email and we'll help.\n\n${site}/candidate/hiring/${h.id}${sig}` });
      break;
    }
    case "confirmJoined": {
      const h = next.hirings.find((x) => x.id === a[0]);
      const p = h?.joinClaim?.feePaymentId && next.payments.find((x) => x.id === h.joinClaim!.feePaymentId && !prev.payments.some((y) => y.id === x.id));
      const co = h && comp(h.companyId);
      if (h && p && co?.email) out.push({ to: co.email, subject: `Invoice: joining fee ${inr(p.amount)}, due ${p.dueDate}`, text: `${hi(co.contactName || co.name)}${p.note}.\nAmount: ${inr(p.amount)}\nDue: ${p.dueDate}\n\nInvoice: ${site}/invoice/${p.id}${sig}` });
      if (h) out.push({ to: OWNER, subject: `Joining confirmed: ${cand(h.candidateId)?.contact.fullName} at ${h.company}`, text: `Joining fee raised. Mark it paid when received to release the coupon. ${site}/admin` });
      break;
    }
    case "markPaid": {
      const p = next.payments.find((x) => x.id === a[0]);
      const was = prev.payments.find((x) => x.id === a[0]);
      if (!p?.paidAt || was?.paidAt) break;
      const co = p.companyId ? comp(p.companyId) : undefined;
      if (co?.email) out.push({ to: co.email, subject: `Payment received: ${inr(p.amount)}`, text: `${hi(co.contactName || co.name)}We received ${inr(p.amount)} for: ${p.note}. Thank you.\n\nInvoice: ${site}/invoice/${p.id}${sig}` });
      const h = next.hirings.find((x) => x.joinClaim?.feePaymentId === p.id && x.joinClaim.couponCode);
      const c = h && cand(h.candidateId);
      if (h && c?.contact.email) out.push({ to: c.contact.email, subject: `Your ${h.joinClaim!.coupon?.toLowerCase()} coupon is ready`, text: `${hi(c.contact.fullName)}Congratulations on your new job at ${h.company}! Your ${h.joinClaim!.coupon?.toLowerCase()} coupon worth ${inr(h.joinClaim!.couponValue ?? COUPON_VALUE)}: ${h.joinClaim!.couponCode}\n\n${site}/candidate/dashboard${sig}` });
      break;
    }
    case "sendNotice": {
      // Owner messages: email every person who got a new one.
      const fresh = <T extends { notices?: { id: string; subject: string; text: string }[] }>(list: T[], old: T[], id: (t: T) => string) =>
        list.flatMap((t) => {
          const was = new Set((old.find((o) => id(o) === id(t))?.notices ?? []).map((n) => n.id));
          return (t.notices ?? []).filter((n) => !was.has(n.id)).map((n) => ({ t, n }));
        });
      for (const { t, n } of fresh(next.candidates, prev.candidates, (c) => c.id))
        if (t.contact.email) out.push({ to: t.contact.email, subject: n.subject, text: n.text });
      for (const { t, n } of fresh(next.companies, prev.companies, (c) => c.id))
        if (t.email) out.push({ to: t.email, subject: n.subject, text: n.text });
      break;
    }
    case "enroll":
    case "toggleSeminar": {
      for (const p of next.payments.filter((x) => !prev.payments.some((y) => y.id === x.id) && x.candidateId)) {
        const c = cand(p.candidateId!);
        if (c?.contact.email) out.push({ to: c.contact.email, subject: `Receipt: ${p.kind.toLowerCase()} ${inr(p.amount)}`, text: `${hi(c.contact.fullName)}${p.note}. Amount: ${inr(p.amount)}.\n\n${site}/learn${sig}` });
      }
      break;
    }
    case "remind": {
      const p = next.payments.find((x) => x.id === a[0]);
      const co = p && comp(p.companyId);
      if (p && !p.paidAt && co?.email) out.push({ to: co.email, subject: `Reminder: ${p.kind} of ${inr(p.amount)} due ${p.dueDate}`, text: `${hi(co.contactName || co.name)}${p.note}.\nAmount: ${inr(p.amount)}\nDue: ${p.dueDate}\n\nInvoice: ${site}/invoice/${p.id}${sig}` });
      break;
    }
  }
  return out;
}

/** Sends the emails in the background and writes each one to the owner's email log. */
export async function deliver(mails: Mail[]) {
  if (!mails.length) return;
  const b = await backend();
  const stamp = new Date().toISOString();
  let i = 0;
  const owner = mails.some((m) => m.to === OWNER) ? await alertEmails() : [];
  for (const m of mails.flatMap((x) => (x.to === OWNER ? owner.map((to) => ({ ...x, to })) : [x]))) {
    const sent = await sendMail(m.to, m.subject, m.text, BRAND);
    const e: EmailLogEntry = { at: new Date().toISOString(), to: m.to, subject: m.subject, sent };
    await b.put([{ kind: "emaillog", id: `${stamp.slice(0, 10)}-e${stamp.slice(11, 23).replace(/\D/g, "")}${String(i++).padStart(3, "0")}`, data: JSON.stringify(e) }]).catch(() => {});
  }
}
