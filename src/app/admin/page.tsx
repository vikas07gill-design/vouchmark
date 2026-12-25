"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useStore } from "@/lib/store";
import { DOC_LABELS, HIRING_FLOW, type HiringStage, type Payment } from "@/lib/types";
import { DocChip } from "@/components/Docs";
import { fmtDate, inr, todayISO } from "@/lib/format";
import { STAGE_STYLE } from "@/lib/hiring";
import { Button, Card, TierBadge, StatusPill, cx } from "@/components/ui";
import { StagePill } from "@/components/HiringRoom";
import { GlassStat, HeroCard } from "@/components/depth";
import { OwnerProfiles } from "@/components/OwnerProfiles";
import { OwnerCoupons } from "@/components/OwnerCoupons";
import { OwnerUpiPayments } from "@/components/OwnerUpiPayments";
import { OwnerTax } from "@/components/OwnerTax";
import { OwnerOutsideJobs } from "@/components/OwnerOutsideJobs";
import { OwnerGovtJobs } from "@/components/OwnerGovtJobs";
import { COUPON_VALUE, type JoiningFee, FREE_NOW } from "@/lib/config";
import { jobLive, sameBuyer } from "@/lib/engine";
import { jobOpen } from "@/lib/focus";

type Tab = "Overview" | "Profiles" | "Payments" | "Subscriptions" | "Coupons" | "Hiring" | "Job posts" | "Companies" | "Job seekers" | "Settings" | "Outside jobs" | "Govt jobs";
/** Owner sections (bottom bar on phones, ?s= in the address). Money and People have small sub-tabs. */
const SECTIONS: Record<string, { title: string; tabs: Tab[] }> = {
  "": { title: "Today", tabs: ["Overview"] },
  money: { title: "Money", tabs: ["Payments", "Subscriptions", "Coupons"] },
  people: { title: "People", tabs: ["Profiles", "Companies", "Job seekers"] },
  hiring: { title: "Hiring", tabs: ["Hiring", "Job posts", "Outside jobs", "Govt jobs"] },
  settings: { title: "Settings & backups", tabs: ["Settings"] },
};

const days = (from: string, to: string) => Math.round((new Date(to).getTime() - new Date(from).getTime()) / 86400000);

export default function OwnerDashboard() {
  const s = useStore();
  const { ready, db } = s;
  const router = useRouter();
  const params = useSearchParams();
  const sKey = params.get("s") ?? "";
  const jobPostsLink = sKey === "hiring" && params.get("t") === "jobs"; // from a "New job post" alert
  const section = SECTIONS[sKey] ?? SECTIONS[""];
  const [picked, setPicked] = useState<Record<string, Tab>>({});
  const tab: Tab = picked[sKey] ?? section.tabs[0];
  useEffect(() => { if (jobPostsLink) setPicked((p) => ({ ...p, hiring: "Job posts" })); }, [jobPostsLink]);
  const setTab = (t: Tab) => {
    const key = Object.keys(SECTIONS).find((k) => SECTIONS[k].tabs.includes(t)) ?? "";
    setPicked({ ...picked, [key]: t });
    if (key !== sKey) router.push(key ? `/admin?s=${key}` : "/admin");
  };
  const upiToCheck = (s.db.payRequests ?? []).filter((r) => r.status === "submitted").length;
  // Backup reminder for Today (the backup panel itself lives in Settings).
  const [lastBackup, setLastBackup] = useState<string | null>();
  useEffect(() => {
    fetch("/api/admin/backup/status", { cache: "no-store" }).then((r) => r.json()).then((j) => j.ok && setLastBackup(j.status?.lastBackupAt ?? null)).catch(() => {});
  }, []);
  const backupStale = lastBackup === null || (!!lastBackup && Date.now() - new Date(lastBackup).getTime() >= 7 * 86400000);
  if (!ready) return null;

  const today = todayISO();
  const month = today.slice(0, 7);
  const coName = (id: string, cand?: string) => (cand ? `${db.candidates.find((c) => c.id === cand)?.contact.fullName ?? cand} (job seeker)` : db.companies.find((c) => c.id === id)?.name ?? id);
  const paid = db.payments.filter((p) => p.paidAt);
  const pending = db.payments.filter((p) => !p.paidAt).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const overdue = pending.filter((p) => p.dueDate < today);
  const thisMonth = paid.filter((p) => p.paidAt!.startsWith(month)).reduce((a, p) => a + p.amount, 0);
  const allTime = paid.reduce((a, p) => a + p.amount, 0);
  const pendingSum = pending.reduce((a, p) => a + p.amount, 0);
  const subs = db.companies.filter((c) => !FREE_NOW && c.subscription).map((c) => ({ c, sub: c.subscription!, left: days(today, c.subscription!.end) }));
  const activeSubs = subs.filter((x) => x.left >= 0);
  const expiring = subs.filter((x) => x.left >= 0 && x.left <= 7);
  const expired = subs.filter((x) => x.left < 0);
  const awaiting = db.companies.filter((c) => !c.approved);
  const toEvaluate = db.candidates.filter((c) => c.status === "Pending Review");
  const stuck = db.hirings.filter((h) => h.stage === "Offer accepted" && h.offer && h.offer.joiningDate < today);
  // Possible hires off the platform (no joining fee): the job seeker says they joined but the company
  // said no or hasn't answered in a week, or an interview / offer card went quiet for 45 days.
  const daysSince = (iso: string) => Math.round((Date.parse(today) - Date.parse(iso.slice(0, 10))) / 86400000);
  const followUp = db.hirings.filter((h) => h.stage !== "Joined" && !stuck.includes(h) && (
    h.joinClaim?.status === "Not confirmed" || (h.joinClaim?.status === "Submitted" && daysSince(h.joinClaim.submittedAt) > 7) ||
    ((h.stage === "Interview confirmed" || h.stage === "Interview done" || h.stage === "Offer sent") && daysSince(h.updatedAt) > 45)));
  const dupOf = (id: string) => sameBuyer(db, { companyId: id }).slice(1).map((x) => db.companies.find((c) => c.id === x)?.name).filter(Boolean);
  const toCheck = db.candidates.flatMap((c) => Object.values(c.resume?.docs ?? {}).filter((m) => !m.verified && !m.sample && m.kind !== "photo").map((m) => ({ c, m })));
  const verifyDoc = (cid: string, id: string) => {
    const c = db.candidates.find((x) => x.id === cid)!;
    s.updateCandidate(cid, { resume: { ...c.resume!, docs: { ...c.resume!.docs, [id]: { ...c.resume!.docs[id], verified: true } } } });
  };
  const byKind = (k: Payment["kind"]) => paid.filter((p) => p.kind === k).reduce((a, p) => a + p.amount, 0);

  return (
    <div className="space-y-6">
      {tab === "Overview" ? (
        <HeroCard>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">Owner dashboard · {fmtDate(today)}</p>
          <h1 className="mt-1 text-3xl font-extrabold">Today</h1>
          <div className="mt-5 grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
            <GlassStat n={inr(thisMonth)} l="Collected this month" />
            <GlassStat n={inr(pendingSum)} l={`Pending · ${overdue.length} overdue`} warn={overdue.length > 0} />
            <GlassStat n={`${activeSubs.length}`} l={`Active subscriptions · ${expiring.length} ending in 7 days`} warn={expiring.length > 0} />
            <GlassStat n={`${db.hirings.filter((h) => h.stage === "Joined").length} / ${db.hirings.length}`} l="Hires completed / hiring cards" />
          </div>
        </HeroCard>
      ) : (
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{section.title}</h1>
      )}

      {section.tabs.length > 1 && (
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          {section.tabs.map((t) => (
            <button key={t} onClick={() => setTab(t)} className={cx("min-h-11 shrink-0 md:min-h-9 rounded-full border px-4 text-sm font-semibold", tab === t ? "border-navy bg-navy text-white" : "border-slate-300 bg-white text-slate-700")}>
              {t}
              {t === "Payments" && overdue.length > 0 && <span className="ml-1.5 rounded-full bg-rose-500 px-1.5 text-xs text-white">{overdue.length}</span>}
            </button>
          ))}
        </div>
      )}

      {tab === "Settings" && (
        <div className="space-y-6">
          <AlertEmailPanel />
          <PlatformPanel />
          <BackupPanel />
        </div>
      )}

      {tab === "Overview" && (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="space-y-3 lg:col-span-2">
            <h2 className="text-lg font-bold">Needs your attention</h2>
            {toCheck.map(({ c, m }) => (
              <Todo key={m.id} tone="plain" text={<>Check <b>{c.contact.fullName}</b>&apos;s {DOC_LABELS[m.kind].toLowerCase()}{m.kind === "payslip" ? " (gives a Payslip verified tick)" : ""}</>}>
                <div className="flex items-center gap-2"><DocChip m={m} /><Button onClick={() => verifyDoc(c.id, m.id)}>Verified</Button></div>
              </Todo>
            ))}
            {awaiting.map((c) => (
              <Todo key={c.id} tone="plain" text={<><b>{c.name}</b> signed up and is waiting for approval (GST {c.gst}){dupOf(c.id).length > 0 && <span className="text-rose-700"> · same GST or mobile as {dupOf(c.id).join(", ")}</span>}</>}>
                <Button onClick={() => s.approveCompany(c.id)}>Approve</Button>
              </Todo>
            ))}
            {overdue.map((p) => (
              <Todo key={p.id} tone="rose" text={<><b>{coName(p.companyId)}</b> owes {inr(p.amount)} ({p.kind}), {days(p.dueDate, today)} days overdue</>}>
                <Button variant="secondary" onClick={() => s.remind(p.id)}>Send reminder</Button>
              </Todo>
            ))}
            {expiring.map(({ c, left }) => (
              <Todo key={c.id} tone="plain" text={<><b>{c.name}</b>: {c.subscription!.plan} ends in {left} day{left === 1 ? "" : "s"} ({fmtDate(c.subscription!.end)}){c.subscription!.autoRenew ? "" : ", auto-renew off"}</>}>
                <a href={`tel:${c.phone}`} className="rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-slate-300">Call</a>
              </Todo>
            ))}
            {followUp.map((h) => (
              <Todo key={h.id} tone="rose" text={<><b>{h.company}</b>: {h.joinClaim?.status === "Not confirmed" ? "job seeker says they joined, company said no" : h.joinClaim ? "job seeker says they joined, company hasn't confirmed for a week" : `no update for ${daysSince(h.updatedAt)} days after ${h.stage.toLowerCase()}`}. Worth a call (possible hire without joining fee).</>}>
                <Link href={`/employer/hiring/${h.id}`} className="rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-slate-300">Open card</Link>
              </Todo>
            ))}
            {stuck.map((h) => (
              <Todo key={h.id} tone="rose" text={<><b>{h.company}</b>: joining date {fmtDate(h.offer!.joiningDate)} has passed but joining is not confirmed. Possible unreported hire.</>}>
                <Link href={`/employer/hiring/${h.id}`} className="rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-slate-300">Open card</Link>
              </Todo>
            ))}
            {expired.map(({ c, left }) => (
              <Todo key={c.id} tone="plain" text={<><b>{c.name}</b>: {c.subscription!.plan} ended {-left} day{left === -1 ? "" : "s"} ago. Browsing is paused until renewal.</>}>
                <a href={`tel:${c.phone}`} className="rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-slate-300">Call</a>
              </Todo>
            ))}
            {backupStale && (
              <Todo tone="plain" text={<>{lastBackup ? "Your last backup is more than a week old." : "No backup downloaded yet."} Download one and keep it safe.</>}>
                <Link href="/admin?s=settings" className="rounded-full bg-navy px-4 py-2 text-sm font-semibold text-white">Back up</Link>
              </Todo>
            )}
            {db.storage !== "mysql" && (
              <Todo tone="rose" text={<>Data is kept in a temporary file because the database is not connected. Check Settings & backups.</>}>
                <Link href="/admin?s=settings" className="rounded-full bg-navy px-4 py-2 text-sm font-semibold text-white">Open</Link>
              </Todo>
            )}
            {upiToCheck > 0 && (
              <Todo tone="plain" text={<>{upiToCheck} UPI payment{upiToCheck > 1 ? "s" : ""} to check. Upload your bank statement to open them.</>}>
                <button onClick={() => setTab("Payments")} className="rounded-full bg-navy px-4 py-2 text-sm font-semibold text-white">Check</button>
              </Todo>
            )}
            {toEvaluate.length > 0 && (
              <Todo tone="plain" text={<>{toEvaluate.length} candidate interview{toEvaluate.length > 1 ? "s" : ""} waiting for evaluation</>}>
                <Link href="/admin/evaluate" className="rounded-full bg-navy px-4 py-2 text-sm font-semibold text-white">Evaluate</Link>
              </Todo>
            )}
            {!awaiting.length && !overdue.length && !expiring.length && !toEvaluate.length && !upiToCheck && !stuck.length && !followUp.length && !expired.length && !toCheck.length && db.storage === "mysql" && !backupStale && <p className="text-sm text-slate-500">All clear.</p>}
          </Card>
          <Card>
            <h2 className="text-lg font-bold">Income by type</h2>
            <p className="text-sm text-slate-500">All time: <b className="text-navy">{inr(allTime)}</b></p>
            <ul className="mt-4 space-y-3 text-sm">
              {(["Subscription", "Unlock", "Joining fee", "Placement fee", "Course fee", "Seminar fee"] as const).map((k) => {
                const v = byKind(k);
                return (
                  <li key={k}>
                    <div className="flex justify-between"><span>{k}</span><b>{inr(v)}</b></div>
                    <div className="mt-1 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-navy" style={{ width: `${allTime ? (v / allTime) * 100 : 0}%` }} /></div>
                  </li>
                );
              })}
            </ul>
            <div className="mt-6 grid grid-cols-2 gap-3 text-center text-sm">
              <Mini n={db.companies.length} l="Companies" />
              <Mini n={db.candidates.length} l="Job seekers" />
              <Mini n={db.requirements.length} l="Job posts" />
              <Mini n={db.candidates.filter((c) => c.status === "Tested").length} l="Tested" />
            </div>
          </Card>
          <Card className="lg:col-span-3">
            <h2 className="text-lg font-bold">Hiring funnel</h2>
            <Funnel stages={["Applied", ...HIRING_FLOW]} counts={(st) => db.hirings.filter((h) => reached(h.stage, st)).length} />
          </Card>
        </div>
      )}

      {tab === "Profiles" && <OwnerProfiles />}

      {tab === "Coupons" && <OwnerCoupons />}

      {tab === "Outside jobs" && <OwnerOutsideJobs />}
      {tab === "Govt jobs" && <OwnerGovtJobs />}

      {tab === "Payments" && (
        <div className="space-y-6">
          <OwnerUpiPayments />
          <OwnerTax />
          <Card className="overflow-x-auto">
            <h2 className="text-lg font-bold">Pending payments · {inr(pendingSum)}</h2>
            <Table head={["Company", "Type", "Details", "Amount", "Due", "Status", "Reminders", ""]}>
              {pending.map((p) => {
                const late = days(p.dueDate, today);
                return (
                  <tr key={p.id}>
                    <Td b>{coName(p.companyId, p.candidateId)}</Td><Td>{p.kind}</Td><Td>{p.note}</Td><Td b>{inr(p.amount)}</Td><Td>{fmtDate(p.dueDate)}</Td>
                    <Td><span className={cx("rounded-full px-2 py-0.5 text-xs font-semibold", late > 0 ? "bg-rose-100 text-rose-700" : "bg-slate-100 text-navy")}>{late > 0 ? `${late} days overdue` : `due in ${-late} days`}</span></Td>
                    <Td>{p.reminders}</Td>
                    <Td><div className="flex flex-wrap gap-2"><Button variant="secondary" onClick={() => s.remind(p.id)}>Remind</Button>
                      <Button variant="secondary" onClick={async () => {
                        const utr = window.prompt(`Bank reference (UTR / NEFT / IMPS ID) of this ${inr(p.amount)} payment. The next bank statement upload marks it paid:`);
                        if (!utr) return;
                        const err = await s.addPayRef(p.id, utr, true);
                        if (err) window.alert(err);
                      }}>{(s.db.payRequests ?? []).some((r) => r.name === "payInvoice" && r.args[0] === p.id && r.status === "submitted") ? "UTR added ✓" : "Add UTR"}</Button>
                      <Button onClick={() => s.markPaid(p.id)}>Mark paid</Button></div></Td>
                  </tr>
                );
              })}
            </Table>
            {pending.length === 0 && <p className="py-4 text-sm text-slate-500">Nothing pending.</p>}
          </Card>
          <Card className="overflow-x-auto">
            <h2 className="text-lg font-bold">Received · {inr(allTime)}</h2>
            <Table head={["Paid on", "From", "Type", "Details", "Amount", ""]}>
              {[...paid].sort((a, b) => b.paidAt!.localeCompare(a.paidAt!)).map((p) => (
                <tr key={p.id}><Td>{fmtDate(p.paidAt!)}</Td><Td b>{coName(p.companyId, p.candidateId)}</Td><Td>{p.kind}</Td><Td>{p.note}</Td><Td b>{inr(p.amount)}{p.paidVia && <span className="block text-xs font-normal text-slate-500">UPI · {p.paidVia.utr || "approved by you"}</span>}</Td><Td><Link href={`/invoice/${p.id}`} className="font-semibold underline">Invoice</Link></Td></tr>
              ))}
            </Table>
          </Card>
        </div>
      )}

      {tab === "Payments" && (
        <Card className="mt-6 overflow-x-auto">
          <h2 className="text-lg font-bold">Reminder emails</h2>
          <p className="text-sm text-slate-500">
            Sent automatically 7, 3 and 1 days before a plan or invoice is due and on the due day, plus unlock and interview reminders.
            {!db.emailReady && " Email is not set up yet (SMTP_USER / SMTP_PASS in Hostinger), so these are listed here but not sent."}
          </p>
          {(db.emailLog ?? []).length === 0 ? <p className="py-3 text-sm text-slate-500">No reminders yet.</p> : (
            <Table head={["When", "To", "Subject", "Status"]}>
              {db.emailLog!.map((e, i) => (
                <tr key={i}><Td>{fmtDate(e.at.slice(0, 10))}</Td><Td>{e.to}</Td><Td>{e.subject}</Td><Td>{e.sent ? "Sent" : "Not sent"}</Td></tr>
              ))}
            </Table>
          )}
        </Card>
      )}

      {tab === "Subscriptions" && (
        <Card className="overflow-x-auto">
          <h2 className="text-lg font-bold">Company subscriptions</h2>
          <p className="text-sm text-slate-500">Plan names and amounts are demo values until pricing is decided.</p>
          <Table head={["Company", "Plan", "Amount", "Start", "End", "Time left", "Auto-renew", "Contact"]}>
            {db.companies.map((c) => {
              const sub = c.subscription;
              const left = sub ? days(today, sub.end) : null;
              return (
                <tr key={c.id}>
                  <Td b>{c.name}</Td>
                  <Td>{sub?.plan ?? (c.approved ? (FREE_NOW ? "Free access" : "No plan") : "Awaiting approval")}</Td>
                  <Td>{sub ? inr(sub.amount) : "—"}{sub?.coupon && <span className="block text-xs text-emerald-700">code {sub.coupon}</span>}</Td>
                  <Td>{sub ? fmtDate(sub.start) : "—"}</Td>
                  <Td>{sub ? fmtDate(sub.end) : "—"}</Td>
                  <Td>
                    {left !== null && (
                      <span className={cx("rounded-full px-2 py-0.5 text-xs font-semibold", left < 0 ? "bg-rose-100 text-rose-700" : left <= 7 ? "bg-slate-100 text-navy" : "bg-emerald-100 text-emerald-800")}>
                        {left < 0 ? `Expired ${-left} days ago` : `${left} days`}
                      </span>
                    )}
                  </Td>
                  <Td>{sub ? (sub.autoRenew ? "On" : "Off") : "—"}</Td>
                  <Td><a href={`tel:${c.phone}`} className="underline">{c.phone}</a></Td>
                </tr>
              );
            })}
          </Table>
        </Card>
      )}

      {tab === "Hiring" && (
        <Card className="overflow-x-auto">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">Hiring completion</h2>
            <Link href="/employer/hiring" className="text-sm font-semibold text-navy">Open board →</Link>
          </div>
          <Table head={["Candidate", "Company", "Role", "Stage", "Last update", "Joining fee", "Coupon", ""]}>
            {[...db.hirings].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).map((h) => {
              const c = db.candidates.find((x) => x.id === h.candidateId);
              const fee = db.payments.find((p) => p.id === h.joinClaim?.feePaymentId) ?? db.payments.find((p) => (p.kind === "Placement fee" || p.kind === "Joining fee") && p.companyId === h.companyId && c && p.note.includes(c.contact.fullName));
              return (
                <tr key={h.id}>
                  <Td b>{c?.contact.fullName}</Td><Td>{h.company}</Td><Td>{h.role}</Td><Td><StagePill stage={h.stage} /></Td><Td>{fmtDate(h.updatedAt)}</Td>
                  <Td>{h.stage === "Joined" ? (fee ? (fee.paidAt ? `Paid ${inr(fee.amount)}` : `Pending ${inr(fee.amount)}`) : "Not raised") : "—"}</Td>
                  <Td>{h.joinClaim ? (h.joinClaim.couponCode ? `${h.joinClaim.coupon} · ${h.joinClaim.couponCode}` : h.joinClaim.status) : "—"}</Td>
                  <Td><Link href={`/employer/hiring/${h.id}`} className="font-semibold underline">Open</Link></Td>
                </tr>
              );
            })}
          </Table>
        </Card>
      )}

      {tab === "Job posts" && (
        <Card className="overflow-x-auto">
          <h2 className="text-lg font-bold">Job posts by companies</h2>
          {db.requirements.length === 0 ? <p className="py-4 text-sm text-slate-500">No job posts yet.</p> : (
            <Table head={["Posted on", "Company", "Job", "City", "Openings", "Contact", "Phone", "Applications", "Status"]}>
              {[...db.requirements].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((r) => (
                <tr key={r.id}>
                  <Td>{fmtDate(r.createdAt)}</Td><Td b>{r.company}</Td><Td>{r.role}</Td><Td>{r.city}</Td><Td>{r.openings}</Td><Td>{r.contactName || "—"}</Td>
                  <Td>{r.phone ? <a href={`tel:${r.phone}`} className="underline">{r.phone}</a> : "—"}</Td>
                  <Td>{db.hirings.filter((h) => h.requirementId === r.id).length}</Td>
                  <Td>{!jobLive(r, db.companies.find((c) => c.id === r.companyId), today) ? "Closed" : jobOpen(r) ? <span className="text-emerald-700">Live</span> : "Hidden (field or city not covered)"}</Td>
                </tr>
              ))}
            </Table>
          )}
        </Card>
      )}

      {tab === "Companies" && (
        <Card className="overflow-x-auto">
          <h2 className="text-lg font-bold">Companies · contact details</h2>
          <Table head={["Company", "Contact person", "Phone", "Email", "GST", "City", "Jobs", "Hires", "Last login", "Status"]}>
            {db.companies.map((c) => (
              <tr key={c.id}>
                <Td b>{c.name}</Td><Td>{c.contactName}</Td>
                <Td><a href={`tel:${c.phone}`} className="underline">{c.phone}</a></Td>
                <Td><a href={`mailto:${c.email}`} className="underline">{c.email}</a></Td>
                <Td>{c.gst}</Td><Td>{c.city}</Td>
                <Td>{db.requirements.filter((r) => r.companyId === c.id).length}</Td>
                <Td>{db.hirings.filter((h) => h.companyId === c.id && h.stage === "Joined").length}</Td>
                <Td>{c.lastLogin ? fmtDate(c.lastLogin) : "—"}</Td>
                <Td>{c.approved ? <span className="text-emerald-700">Approved</span> : <Button onClick={() => s.approveCompany(c.id)}>Approve</Button>}</Td>
              </tr>
            ))}
          </Table>
        </Card>
      )}

      {tab === "Job seekers" && (
        <Card className="overflow-x-auto">
          <h2 className="text-lg font-bold">Job seekers · contact details</h2>
          <Table head={["Name", "ID", "Phone", "Email", "City", "Exp.", "Status", "Badge", "Applications", "Joined site"]}>
            {db.candidates.map((c) => (
              <tr key={c.id}>
                <Td b>{c.contact.fullName}</Td><Td>{c.id.toUpperCase()}</Td>
                <Td><a href={`tel:${c.contact.phone}`} className="underline">{c.contact.phone}</a></Td>
                <Td><a href={`mailto:${c.contact.email}`} className="underline">{c.contact.email}</a></Td>
                <Td>{c.city}</Td><Td>{c.experienceYears} yrs</Td>
                <Td><StatusPill status={c.status} /></Td>
                <Td>{c.evaluation ? <TierBadge tier={c.evaluation.tier} /> : "—"}</Td>
                <Td>{db.hirings.filter((h) => h.candidateId === c.id).length}</Td>
                <Td>{fmtDate(c.createdAt)}</Td>
              </tr>
            ))}
          </Table>
        </Card>
      )}
    </div>
  );
}

const ORDER: HiringStage[] = ["Applied", ...HIRING_FLOW];
function reached(stage: HiringStage, target: HiringStage) {
  if (stage === "Not selected" || stage === "Withdrawn") return target === "Applied" || target === "Unlocked";
  return ORDER.indexOf(stage) >= ORDER.indexOf(target);
}

function Funnel({ stages, counts }: { stages: HiringStage[]; counts: (s: HiringStage) => number }) {
  const max = Math.max(1, ...stages.map(counts));
  return (
    <div className="mt-4 grid gap-3 sm:grid-cols-8">
      {stages.map((st) => {
        const n = counts(st);
        return (
          <div key={st} className="flex flex-col items-center gap-2 text-center">
            <div className="flex h-28 w-full items-end rounded-2xl bg-slate-50 p-1">
              <div className={cx("w-full rounded-xl", STAGE_STYLE[st])} style={{ height: `${Math.max(8, (n / max) * 100)}%` }} />
            </div>
            <p className="text-xl font-extrabold">{n}</p>
            <p className="text-xs text-slate-500">{st}</p>
          </div>
        );
      })}
    </div>
  );
}

function Mini({ n, l }: { n: number; l: string }) {
  return <div className="rounded-xl bg-slate-50 p-3"><p className="text-xl font-extrabold">{n}</p><p className="text-xs text-slate-500">{l}</p></div>;
}
function Todo({ tone, text, children }: { tone: "plain" | "rose"; text: React.ReactNode; children: React.ReactNode }) {
  const bg = { plain: "bg-slate-50 ring-slate-200", rose: "bg-rose-50 ring-rose-200" }[tone];
  return <div className={cx("flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4 text-sm ring-1", bg)}><p>{text}</p>{children}</div>;
}
function Table({ head, children }: { head: string[]; children: React.ReactNode }) {
  return (
    <table className="mt-4 w-full min-w-[720px] text-left text-sm">
      <thead><tr className="border-b border-slate-200 text-xs uppercase text-slate-500">{head.map((h) => <th key={h} className="px-2 py-2 font-semibold">{h}</th>)}</tr></thead>
      <tbody className="divide-y divide-slate-100">{children}</tbody>
    </table>
  );
}
function Td({ children, b }: { children: React.ReactNode; b?: boolean }) {
  return <td className={cx("px-2 py-2.5 align-middle", b && "font-semibold text-navy")}>{children}</td>;
}

// Where the owner gets an email when a job is posted or someone signs up.
function AlertEmailPanel() {
  const { db, setAlertEmails } = useStore();
  const [v, setV] = useState((db.alertEmails ?? []).join(", "));
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <Card>
      <h2 className="text-lg font-bold">Email alerts to you</h2>
      <p className="text-sm text-slate-500">You get an email when a company posts a job, when a job seeker or company signs up, and for interviews, joinings and payments.</p>
      <form className="mt-3 flex flex-wrap items-center gap-2" onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true); setMsg("");
        const err = await setAlertEmails(v);
        setBusy(false);
        setMsg(err ?? "Saved. We sent a test email, so check your inbox and spam folder.");
      }}>
        <input aria-label="Email for alerts" className="min-w-0 flex-1 basis-64" value={v} onChange={(e) => setV(e.target.value)} placeholder="you@gmail.com" autoCapitalize="none" inputMode="email" />
        <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save and send test"}</Button>
      </form>
      <p className="mt-2 text-xs text-slate-500">Up to 3 addresses, separated by commas.</p>
      {msg && <p role="status" className="mt-2 text-sm text-slate-700">{msg}</p>}
    </Card>
  );
}

// Platform switches: sample-data (demo) mode and where data is stored.
function PlatformPanel() {
  const s = useStore();
  const { db } = s;
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const toggle = async () => {
    const on = !db.demoMode;
    if (!on && !window.confirm("Switch off demo mode? One-tap sample logins stop working and everyone must log in with a one-time code. Turn it off only once email (SMTP) is set up.")) return;
    setBusy(true); setMsg("");
    const err = await s.setDemoMode(on);
    setBusy(false);
    setMsg(err ?? (on ? "Demo mode is on." : "Demo mode is off. Real logins only."));
  };
  return (
    <div className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl bg-white p-4 text-sm ring-1 ring-slate-200">
      <span className={cx("rounded-full px-3 py-1 text-xs font-bold", db.storage === "mysql" ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800")}>
        {db.storage === "mysql" ? "Data: MySQL database" : "Data: temporary file (database not connected)"}
      </span>
      <span className={cx("rounded-full px-3 py-1 text-xs font-bold", db.demoMode ? "bg-slate-100 text-navy" : "bg-emerald-100 text-emerald-800")}>
        {db.demoMode ? "Demo mode: sample logins on" : "Live mode: real logins only"}
      </span>
      <button disabled={busy} onClick={toggle} className="rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-slate-300 hover:bg-slate-50">
        {db.demoMode ? "Switch to live mode" : "Turn demo mode back on"}
      </button>
      {db.demoMode && <button className="text-xs text-slate-500 underline" onClick={() => { if (window.confirm("Reset all data to the starting sample? Everything added since will be lost.")) s.reset(); }}>Reset sample data</button>}
      <button disabled={busy} className="text-xs font-semibold text-rose-700 underline" onClick={async () => {
        if (window.prompt("This deletes ALL candidates, companies, jobs, hirings, payments, documents and course batches, and logs everyone else out. Settings stay. It cannot be undone. Type CLEAR to continue.") !== "CLEAR") return;
        setBusy(true); setMsg("");
        const err = await s.clearAll();
        setBusy(false);
        setMsg(err ?? "All data cleared. The platform is empty and ready for real users.");
      }}>Clear all data for launch</button>
      {msg && <span className="text-xs text-slate-600">{msg}</span>}
      <JoiningFeeSetting />
    </div>
  );
}

// The company joining fee: % of annual CTC or a fixed amount.
function JoiningFeeSetting() {
  const { db, setJoiningFee } = useStore();
  const [f, setF] = useState<JoiningFee>(db.joiningFee);
  const [msg, setMsg] = useState("");
  const save = async () => { const err = await setJoiningFee(f); setMsg(err ?? "Saved. New joinings use this fee."); };
  return (
    <div className="flex w-full flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
      <b className="text-xs">Company joining fee:</b>
      <select value={f.mode} onChange={(e) => setF({ ...f, mode: e.target.value as JoiningFee["mode"] })} className="text-xs">
        <option value="pct">% of annual CTC</option>
        <option value="fixed">Fixed amount</option>
      </select>
      {f.mode === "pct"
        ? <input type="number" step={0.01} className="w-24 text-xs" value={f.pct} onChange={(e) => setF({ ...f, pct: Number(e.target.value) })} />
        : <input type="number" step={500} className="w-32 text-xs" value={f.fixed} onChange={(e) => setF({ ...f, fixed: Number(e.target.value) })} />}
      <span className="text-xs text-slate-500">{f.mode === "pct" ? "% (5% = 60% of one month's salary)" : "₹ per joining"}</span>
      <button onClick={save} className="rounded-full bg-navy px-3 py-1 text-xs font-semibold text-white">Save</button>
      <span className="text-xs text-slate-500">Each candidate gets a {inr(COUPON_VALUE)} movie or food coupon out of it once the fee is settled.</span>
      {msg && <span className="text-xs text-slate-600">{msg}</span>}
    </div>
  );
}

// Backups: download everything (records + uploaded documents) and put a backup back.
type BackupStatus = { storage: "mysql" | "file"; usedBytes?: number; docs: number; files: number; fileBytes: number; lastBackupAt?: string; lastRestoreAt?: string };
const mb = (n: number) => (n >= 1024 ** 3 ? `${(n / 1024 ** 3).toFixed(2)} GB` : `${(n / 1024 ** 2).toFixed(1)} MB`);
const DB_LIMIT = 3 * 1024 ** 3; // Hostinger web hosting: 3 GB per database

function BackupPanel() {
  const [st, setSt] = useState<BackupStatus>();
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const load = () => fetch("/api/admin/backup/status", { cache: "no-store" }).then((r) => r.json()).then((j) => j.ok && setSt(j.status)).catch(() => {});
  useEffect(() => { load(); }, []);
  const ago = st?.lastBackupAt ? Math.floor((Date.now() - new Date(st.lastBackupAt).getTime()) / 86400000) : undefined;
  const stale = ago === undefined || ago >= 7;
  const restore = async (f: File) => {
    if (window.prompt(`Restore "${f.name}"? All current records and documents are replaced by the ones in this backup. Anything added after the backup was made is lost. Download a fresh backup first if unsure. Type RESTORE to continue.`) !== "RESTORE") return;
    setBusy(true); setMsg("Restoring… keep this page open.");
    const r = await fetch("/api/admin/restore", { method: "POST", headers: { "x-confirm": "RESTORE", "content-type": "application/x-ndjson" }, body: f }).then((x) => x.json()).catch(() => ({ ok: false, error: "Upload failed. Check your connection and try again." }));
    setBusy(false);
    if (r.ok) { setMsg(`Restored ${r.docs} records and ${r.files} documents. Reloading…`); setTimeout(() => window.location.reload(), 1200); }
    else setMsg(r.error ?? "Restore failed.");
  };
  return (
    <div className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl bg-white p-4 text-sm ring-1 ring-slate-200">
      <b>Backups</b>
      <span className={cx("rounded-full px-3 py-1 text-xs font-bold", stale ? "bg-rose-100 text-rose-700" : "bg-emerald-100 text-emerald-800")}>
        {ago === undefined ? "No backup downloaded yet" : ago === 0 ? "Last backup: today" : `Last backup: ${ago} day${ago === 1 ? "" : "s"} ago`}
      </span>
      <a href="/api/admin/backup" download onClick={() => setTimeout(load, 4000)} className="rounded-full bg-navy px-3 py-1 text-xs font-semibold text-white">Download full backup</a>
      <label className={cx("cursor-pointer text-xs font-semibold text-slate-600 underline", busy && "pointer-events-none opacity-50")}>
        Restore from a backup
        <input type="file" accept=".ccbackup,application/x-ndjson" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) restore(f); }} />
      </label>
      {msg && <span className="text-xs text-slate-600">{msg}</span>}
      {st && (
        <span className="w-full text-xs text-slate-500">
          {st.docs} records, {st.files} uploaded documents ({mb(st.fileBytes)}).
          {st.usedBytes !== undefined && <> Database uses {mb(st.usedBytes)} of about 3 GB{st.usedBytes > DB_LIMIT * 0.6 && <b className="text-rose-700"> (over 60%: time to move documents to file storage)</b>}.</>}
          {" "}Download a backup every week and keep it somewhere safe (Google Drive or your computer). It holds personal data, so don&apos;t share it.
        </span>
      )}
    </div>
  );
}
