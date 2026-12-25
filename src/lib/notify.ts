// Alerts for the bell icon, worked out from the data each person can already see.
import type { View } from "./view";
import { companyAccess, overdueDays, unlockEnd, OVERDUE_PAUSE_DAYS } from "./engine";
import { DOC_LABELS } from "./types";
import { BRAND, FREE_NOW } from "./config";

export type Note = { id: string; at: string; text: string; href: string; urgent?: boolean };

const days = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86400000);
/** Short stable tag for a set of ids, so a summary alert only comes back as unread when what it counts changes (not every new day). */
const tag = (ids: string[]) => { let h = 0; for (const ch of [...ids].sort().join("|")) h = (h * 31 + ch.charCodeAt(0)) | 0; return (h >>> 0).toString(36); };
const recent = (at: string | undefined, today: string, n = 14) => !!at && days(at.slice(0, 10), today) <= n;

/** Messages from the owner stay in the bell for 30 days (all of them are on /messages). */
const noticeNotes = (list: { id: string; at: string; subject: string }[] | undefined, today: string): Note[] =>
  (list ?? []).filter((n) => recent(n.at, today, 30)).map((n) => ({ id: `notice-${n.id}`, at: n.at.slice(0, 10), text: `Message from ${BRAND}: ${n.subject}`, href: "/messages", urgent: true }));

export function notificationsFor(v: View, today: string): Note[] {
  const role = v.session?.role;
  const out: Note[] = [];
  const name = (id: string) => v.candidates.find((c) => c.id === id)?.contact.fullName || id.toUpperCase();

  if (role === "company") {
    const co = v.companies[0];
    if (!co) return [];
    out.push(...noticeNotes(co.notices, today));
    const sub = co.subscription;
    const access = companyAccess(co, today);
    if (sub && !FREE_NOW && access === "active" && days(today, sub.end) <= 7)
      out.push({ id: `plan-${sub.end}`, at: today, text: `Your browsing plan ends on ${sub.end} (${days(today, sub.end) + 1} days left).`, href: "/employer/billing-and-unlocks", urgent: days(today, sub.end) <= 1 });
    if (access === "expired") out.push({ id: `plan-ended-${sub?.end}`, at: sub!.end, text: "Your browsing plan has ended. Renew to browse and unlock.", href: "/employer/billing-and-unlocks", urgent: true });
    for (const s of v.shortlist.filter((x) => x.status === "Unlocked")) {
      const end = unlockEnd(s), left = days(today, end);
      if (left >= 0 && left <= 3) out.push({ id: `unlock-${s.candidateId}-${end}`, at: today, text: `Unlock for ${name(s.candidateId)} ends on ${end}.`, href: `/talent/${s.candidateId}` });
    }
    for (const p of v.payments.filter((x) => !x.paidAt)) {
      const left = days(today, p.dueDate);
      if (left <= 7) out.push({ id: `due-${p.id}-${left < 0 ? "late" : "soon"}`, at: today, text: left < 0 ? `${p.kind} of ₹${p.amount.toLocaleString("en-IN")} is ${-left} days overdue.` : `${p.kind} of ₹${p.amount.toLocaleString("en-IN")} is due on ${p.dueDate}.`, href: `/invoice/${p.id}`, urgent: left < 0 });
    }
    const late = overdueDays(v, co.id, today);
    if (late > OVERDUE_PAUSE_DAYS) out.push({ id: `paused-${co.id}`, at: today, text: "New unlocks are paused until your overdue invoice is settled.", href: "/employer/billing-and-unlocks", urgent: true });
    for (const h of v.hirings) {
      if (h.stage === "Applied") out.push({ id: `app-${h.id}`, at: h.createdAt.slice(0, 10), text: `${name(h.candidateId)} applied for ${h.role}.`, href: `/employer/hiring/${h.id}` });
      if (h.joinClaim?.status === "Submitted") out.push({ id: `joined-${h.id}`, at: h.joinClaim.submittedAt, text: `${name(h.candidateId)} says they have joined. Please confirm.`, href: `/employer/hiring/${h.id}`, urgent: true });
      if (h.stage === "Offer accepted") out.push({ id: `accepted-${h.id}`, at: h.updatedAt.slice(0, 10), text: `${name(h.candidateId)} accepted your offer.`, href: `/employer/hiring/${h.id}` });
      if (h.stage === "Interview confirmed" && recent(h.updatedAt, today, 7)) out.push({ id: `picked-${h.id}-${h.round}`, at: h.updatedAt.slice(0, 10), text: `${name(h.candidateId)} picked an interview time.`, href: `/employer/hiring/${h.id}` });
      if (h.stage === "Withdrawn" && recent(h.updatedAt, today, 7)) out.push({ id: `declined-${h.id}`, at: h.updatedAt.slice(0, 10), text: `${name(h.candidateId)} declined your offer.`, href: `/employer/hiring/${h.id}` });
      if (h.docsShared && h.stage === "Offer accepted") out.push({ id: `docs-${h.id}`, at: h.updatedAt.slice(0, 10), text: `${name(h.candidateId)} shared joining documents.`, href: `/employer/hiring/${h.id}` });
      const lastC = h.messages.at(-1);
      if (lastC?.from === "candidate" && recent(lastC.at, today, 7)) out.push({ id: `msg-${lastC.id}`, at: lastC.at.slice(0, 10), text: `New message from ${name(h.candidateId)}.`, href: `/employer/hiring/${h.id}` });
    }
  }

  if (role === "candidate") {
    const me = v.candidates[0];
    if (!me) return [];
    for (const o of v.moneyOffers ?? [])
      if (o.live && me.moneyNotify?.includes(o.id) && recent(o.liveAt, today, 30))
        out.push({ id: `offer-${o.id}-${o.liveAt}`, at: o.liveAt!, text: `${o.title} with ${o.partner} is now live. Take a look.`, href: "/candidate/offers" });
    out.push(...noticeNotes(me.notices, today));
    if (me.slot) out.push({ id: `slot-${me.slot.date}-${me.slot.time}`, at: today, text: `Your skill interview is booked for ${me.slot.date} at ${me.slot.time}.`, href: "/candidate/dashboard" });
    if (me.evaluation && recent(me.evaluation.date, today, 30)) out.push({ id: `badge-${me.evaluation.date}`, at: me.evaluation.date, text: `You earned the ${me.evaluation.tier} badge.`, href: "/candidate/dashboard" });
    for (const m of Object.values(me.resume?.docs ?? {}))
      if (m.verified && recent(m.verifiedAt, today, 30)) out.push({ id: `doc-${m.id}`, at: m.verifiedAt!, text: `Your ${DOC_LABELS[m.kind].toLowerCase()} was checked and verified.`, href: "/candidate/documents" });
    for (const h of v.hirings) {
      if (h.stage === "Interview proposed") out.push({ id: `slots-${h.id}-${h.round}`, at: h.updatedAt.slice(0, 10), text: `${h.company} proposed interview times. Pick one.`, href: `/candidate/hiring/${h.id}`, urgent: true });
      if (h.stage === "Offer sent") out.push({ id: `offer-${h.id}`, at: h.updatedAt.slice(0, 10), text: `${h.company} sent you an offer.`, href: `/candidate/hiring/${h.id}`, urgent: true });
      if (h.stage === "Unlocked" && recent(h.updatedAt, today, 7)) out.push({ id: `unl-${h.id}`, at: h.updatedAt.slice(0, 10), text: `${h.company} unlocked your profile.`, href: `/candidate/hiring/${h.id}` });
      const j = h.joinClaim;
      if (j?.status === "Employer Confirmed") out.push({ id: `conf-${h.id}`, at: j.confirmedAt ?? today, text: `${h.company} confirmed your joining. Your coupon comes once their fee is settled.`, href: "/candidate/dashboard" });
      if (j?.couponCode) out.push({ id: `coupon-${h.id}`, at: j.issuedAt ?? today, text: `Your ${j.coupon?.toLowerCase()} coupon is ready: ${j.couponCode}`, href: "/candidate/dashboard", urgent: true });
      if (h.stage === "Not selected" && recent(h.updatedAt, today, 7)) out.push({ id: `ns-${h.id}`, at: h.updatedAt.slice(0, 10), text: `${h.company} did not move ahead this time.`, href: `/candidate/hiring/${h.id}` });
      if (h.result?.outcome === "Selected" && h.stage === "Interview done") out.push({ id: `sel-${h.id}`, at: h.updatedAt.slice(0, 10), text: `${h.company} selected you. Offer coming soon.`, href: `/candidate/hiring/${h.id}` });
      if (h.stage === "Interview confirmed") { const s = h.slots.find((x) => x.status === "confirmed" && x.round === h.round); if (s && s.date >= today) out.push({ id: `iv-${s.id}`, at: h.updatedAt.slice(0, 10), text: `Interview with ${h.company} on ${s.date} at ${s.time}.`, href: `/candidate/hiring/${h.id}` }); }
      const lastM = h.messages.at(-1);
      if (lastM?.from === "company" && recent(lastM.at, today, 7)) out.push({ id: `msg-${lastM.id}`, at: lastM.at.slice(0, 10), text: `New message from ${h.company}.`, href: `/candidate/hiring/${h.id}` });
      if (j?.status === "Not confirmed") out.push({ id: `rej-${h.id}`, at: today, text: `${h.company} did not confirm your joining.`, href: `/candidate/hiring/${h.id}` });
    }
  }

  if (role === "owner") {
    for (const c of v.companies.filter((x) => !x.approved)) out.push({ id: `signup-co-${c.id}`, at: c.joinedAt, text: `${c.name} signed up and needs approval.`, href: "/admin", urgent: true });
    for (const c of v.candidates.filter((x) => recent(x.createdAt, today, 7))) out.push({ id: `signup-${c.id}`, at: c.createdAt, text: `New job seeker: ${c.contact.fullName} (${c.city}).`, href: "/admin?s=people" });
    for (const r of v.requirements.filter((x) => recent(x.createdAt, today, 7))) out.push({ id: `job-${r.id}`, at: r.createdAt, text: `New job post: ${r.role} at ${r.company} (${r.city}).`, href: "/admin?s=hiring&t=jobs" });
    for (const p of v.payments.filter((x) => x.paidAt && recent(x.paidAt, today, 3) && x.companyId)) out.push({ id: `paid-${p.id}`, at: p.paidAt!, text: `Received ₹${p.amount.toLocaleString("en-IN")}: ${p.kind}.`, href: "/admin" });
    const overdue = v.payments.filter((x) => !x.paidAt && x.dueDate < today);
    if (overdue.length) out.push({ id: `overdue-${tag(overdue.map((p) => p.id))}`, at: today, text: `${overdue.length} invoice${overdue.length > 1 ? "s are" : " is"} overdue (₹${overdue.reduce((a, p) => a + p.amount, 0).toLocaleString("en-IN")}).`, href: "/admin", urgent: true });
    const docIds = v.candidates.flatMap((c) => Object.values(c.resume?.docs ?? {}).filter((m) => !m.verified && !m.sample && m.kind !== "photo").map((m) => m.id));
    const docs = docIds.length;
    if (docs) out.push({ id: `docs-${tag(docIds)}`, at: today, text: `${docs} document${docs > 1 ? "s" : ""} to check.`, href: "/admin" });
    for (const h of v.hirings.filter((x) => x.joinClaim?.status === "Employer Confirmed")) out.push({ id: `fee-${h.id}`, at: h.joinClaim!.confirmedAt ?? today, text: `${name(h.candidateId)} joined ${h.company}. Joining fee awaited, then release the coupon.`, href: "/admin/evaluate" });
    for (const h of v.hirings.filter((x) => x.joinClaim?.status === "Submitted")) out.push({ id: `claim-${h.id}`, at: h.joinClaim!.submittedAt, text: `${name(h.candidateId)} says they joined ${h.company}. Waiting for the company to confirm.`, href: "/admin" });
    const evalIds = v.candidates.filter((c) => c.status === "Pending Review").map((c) => c.id);
    const evals = evalIds.length;
    if (evals) out.push({ id: `evals-${tag(evalIds)}`, at: today, text: `${evals} interview${evals > 1 ? "s" : ""} waiting for evaluation.`, href: "/admin/evaluate" });
  }
  return out.sort((a, b) => Number(!!b.urgent) - Number(!!a.urgent) || b.at.localeCompare(a.at));
}
