"use client";
// Owner dashboard "Profiles" tab: every job seeker and company, what is missing on
// each, the full profile on click, and messages (bell + email) to one or many.
import Link from "next/link";
import { Fragment, useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { DOC_LABELS, type Candidate, type Company } from "@/lib/types";
import { companyAccess } from "@/lib/engine";
import { CANDIDATE_CHECKS, COMPANY_CHECKS, TEMPLATES, candidateIssues, companyIssues, completeness, fillTemplate, type Issue, type Target } from "@/lib/profileCheck";
import { fmtDate, inr, todayISO } from "@/lib/format";
import { DocChip } from "./Docs";
import { Button, Card, StatusPill, TierBadge, cx } from "./ui";

type Kind = Target["kind"];
type Row = { kind: Kind; id: string; name: string; sub: string; email: string; phone: string; joined: string; issues: Issue[]; score: number; c?: Candidate; co?: Company };

export function OwnerProfiles() {
  const s = useStore();
  const { db } = s;
  const today = todayISO();
  const [kind, setKind] = useState<Kind>("candidate");
  const [q, setQ] = useState("");
  const [issue, setIssue] = useState("");
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState<string>();
  const [compose, setCompose] = useState(false);

  const rows = useMemo<Row[]>(() => kind === "candidate"
    ? db.candidates.map((c) => { const issues = candidateIssues(c); return { kind, id: c.id, name: c.contact.fullName || c.id.toUpperCase(), sub: `${c.role} · ${c.city} · ${c.experienceYears} yrs`, email: c.contact.email, phone: c.contact.phone, joined: c.createdAt, issues, score: completeness(issues, CANDIDATE_CHECKS), c }; })
    : db.companies.map((co) => { const issues = companyIssues(co, db, today); return { kind, id: co.id, name: co.name, sub: `${co.contactName || "No contact"} · ${co.city}`, email: co.email, phone: co.phone, joined: co.joinedAt, issues, score: completeness(issues, COMPANY_CHECKS), co }; }),
  [db, kind, today]);

  const issueCounts = useMemo(() => {
    const m = new Map<string, { label: string; n: number }>();
    for (const r of rows) for (const i of r.issues) m.set(i.key, { label: i.label.replace(/^\d+ /, "").replace(/ \d+ days.*/, ""), n: (m.get(i.key)?.n ?? 0) + 1 });
    return [...m.entries()].sort((a, b) => b[1].n - a[1].n);
  }, [rows]);

  const needle = q.trim().toLowerCase();
  const shown = rows
    .filter((r) => !issue || (issue === "any" ? r.issues.some((i) => i.ask) : r.issues.some((i) => i.key === issue)))
    .filter((r) => !needle || [r.name, r.sub, r.email, r.phone, r.id].some((v) => v.toLowerCase().includes(needle)))
    .sort((a, b) => a.score - b.score || b.joined.localeCompare(a.joined));
  const allOn = shown.length > 0 && shown.every((r) => sel.has(r.id));
  const toggle = (id: string) => setSel((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const switchKind = (k: Kind) => { setKind(k); setSel(new Set()); setIssue(""); setOpen(undefined); setCompose(false); };
  const avg = rows.length ? Math.round(rows.reduce((a, r) => a + r.score, 0) / rows.length) : 0;
  const complete = rows.filter((r) => !r.issues.some((i) => i.ask)).length;
  const selected = rows.filter((r) => sel.has(r.id));

  return (
    <div className="space-y-6">
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold">Profile review</h2>
            <p className="text-sm text-slate-500">Every {kind === "candidate" ? "job seeker" : "company"}, what is missing, and a message by bell and email to one or many.</p>
          </div>
          <div className="flex gap-1 rounded-full bg-slate-100 p-1">
            {(["candidate", "company"] as const).map((k) => (
              <button key={k} onClick={() => switchKind(k)} className={cx("rounded-full px-4 py-1.5 text-sm font-semibold", kind === k ? "bg-white shadow" : "text-slate-600")}>
                {k === "candidate" ? `Job seekers (${db.candidates.length})` : `Companies (${db.companies.length})`}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 text-center text-sm sm:grid-cols-4">
          <Stat n={`${rows.length}`} l="Profiles" />
          <Stat n={`${complete}`} l="Complete" />
          <Stat n={`${rows.length - complete}`} l="Missing something" warn={rows.length - complete > 0} />
          <Stat n={`${avg}%`} l="Average completeness" />
        </div>
        <div className="flex flex-wrap gap-2">
          <Chip on={!issue} onClick={() => setIssue("")}>All</Chip>
          <Chip on={issue === "any"} onClick={() => setIssue("any")}>Needs an update</Chip>
          {issueCounts.map(([k, v]) => <Chip key={k} on={issue === k} onClick={() => setIssue(k)}>{v.label} · {v.n}</Chip>)}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, city, email, phone or ID" className="min-w-60 flex-1" />
          <span className="text-sm text-slate-500">{sel.size} selected</span>
          <Button disabled={!sel.size} onClick={() => setCompose(true)}>Message selected</Button>
        </div>
      </Card>

      {compose && <Composer targets={selected} onClose={() => setCompose(false)} onSent={() => { setSel(new Set()); }} />}

      <Card className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <th className="px-2 py-2"><input type="checkbox" aria-label="Select all shown" checked={allOn} onChange={() => setSel(allOn ? new Set() : new Set([...sel, ...shown.map((r) => r.id)]))} /></th>
              <th className="px-2 py-2 font-semibold">{kind === "candidate" ? "Job seeker" : "Company"}</th>
              <th className="px-2 py-2 font-semibold">Complete</th>
              <th className="px-2 py-2 font-semibold">Missing / flags</th>
              <th className="px-2 py-2 font-semibold">Last message</th>
              <th className="px-2 py-2 font-semibold"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {shown.map((r) => {
              const last = (r.c?.notices ?? r.co?.notices ?? []).at(-1);
              return (
                <Fragment key={r.id}>
                  <tr className={cx(open === r.id && "bg-amber-50/50")}>
                    <td className="px-2 py-2.5"><input type="checkbox" aria-label={`Select ${r.name}`} checked={sel.has(r.id)} onChange={() => toggle(r.id)} /></td>
                    <td className="px-2 py-2.5">
                      <button onClick={() => setOpen(open === r.id ? undefined : r.id)} className="text-left">
                        <span className="font-semibold text-slate-900 underline decoration-slate-300">{r.name}</span>
                        <span className="block text-xs text-slate-500">{r.sub}</span>
                      </button>
                    </td>
                    <td className="px-2 py-2.5"><Meter v={r.score} /></td>
                    <td className="px-2 py-2.5">
                      <div className="flex max-w-md flex-wrap gap-1">
                        {r.issues.length === 0 && <span className="text-xs text-emerald-700">All good</span>}
                        {r.issues.map((i) => <span key={i.key} className={cx("rounded-full px-2 py-0.5 text-xs", i.ask ? "bg-amber-100 text-amber-900" : "bg-slate-100 text-slate-600")}>{i.label}</span>)}
                      </div>
                    </td>
                    <td className="px-2 py-2.5 text-xs text-slate-500">{last ? fmtDate(last.at.slice(0, 10)) : "—"}</td>
                    <td className="px-2 py-2.5 text-right">
                      <button onClick={() => { setSel(new Set([r.id])); setCompose(true); }} className="rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-slate-300 hover:bg-slate-50">Message</button>
                    </td>
                  </tr>
                  {open === r.id && <tr><td colSpan={6} className="bg-slate-50/60 p-4">{r.c ? <CandidateDetail c={r.c} issues={r.issues} /> : <CompanyDetail co={r.co!} issues={r.issues} />}</td></tr>}
                </Fragment>
              );
            })}
          </tbody>
        </table>
        {shown.length === 0 && <p className="py-4 text-sm text-slate-500">No profiles match.</p>}
      </Card>
    </div>
  );
}

function Composer({ targets, onClose, onSent }: { targets: Row[]; onClose: () => void; onSent: () => void }) {
  const s = useStore();
  const [tpl, setTpl] = useState(TEMPLATES[0]);
  const [subject, setSubject] = useState(TEMPLATES[0].subject);
  const [text, setText] = useState(TEMPLATES[0].text);
  const [msg, setMsg] = useState("");
  const pick = (id: string) => { const t = TEMPLATES.find((x) => x.id === id)!; setTpl(t); setSubject(t.subject); setText(t.text); setMsg(""); };
  const first = targets[0];
  const noEmail = targets.filter((r) => !r.email).length;
  const send = () => {
    if (!targets.length) return;
    if (targets.length > 1 && !window.confirm(`Send this message to ${targets.length} people? Each gets it in their bell and by email.`)) return;
    const n = s.sendNotice(targets.map((r) => ({ kind: r.kind, id: r.id })), subject, text);
    if (n) { setMsg(`Sent to ${n} ${n === 1 ? "person" : "people"}: bell notification${noEmail ? `, and email to ${n - noEmail}` : " and email"}.`); onSent(); }
  };
  return (
    <Card className="space-y-3 ring-2 ring-amber-300">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-bold">Message {targets.length === 1 ? first?.name : `${targets.length} people`}</h3>
        <button onClick={onClose} className="text-sm text-slate-500 underline">Close</button>
      </div>
      {targets.length > 1 && <p className="text-xs text-slate-500">{targets.slice(0, 8).map((r) => r.name).join(", ")}{targets.length > 8 ? ` and ${targets.length - 8} more` : ""}</p>}
      <div className="flex flex-wrap gap-2">
        {TEMPLATES.map((t) => <Chip key={t.id} on={tpl.id === t.id} onClick={() => pick(t.id)}>{t.label}</Chip>)}
      </div>
      <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject" className="w-full" />
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={8} className="w-full font-mono text-sm" />
      <p className="text-xs text-slate-500">
        <b>{"{name}"}</b> becomes each person&apos;s name, <b>{"{missing}"}</b> lists what is missing on their own profile, <b>{"{link}"}</b> is the page where they update it.
        {noEmail > 0 && ` ${noEmail} of them ${noEmail === 1 ? "has" : "have"} no email, so they only get the bell notification.`}
        {s.db.emailReady === false && " Email is not set up on the server, so only bell notifications go out (emails are listed in the email log)."}
      </p>
      {first && (
        <div className="rounded-xl bg-slate-50 p-3 text-sm">
          <p className="text-xs font-semibold uppercase text-slate-500">Preview for {first.name}</p>
          <p className="mt-1 font-semibold">{fillTemplate(subject, first.kind, first.kind === "company" ? first.co!.contactName || first.name : first.name, first.issues)}</p>
          <p className="mt-1 whitespace-pre-line text-slate-700">{fillTemplate(text, first.kind, first.kind === "company" ? first.co!.contactName || first.name : first.name, first.issues)}</p>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Button disabled={!subject.trim() || !text.trim() || !targets.length} onClick={send}>Send by bell and email</Button>
        {msg && <span className="text-sm text-emerald-700">{msg}</span>}
      </div>
    </Card>
  );
}

function CandidateDetail({ c, issues }: { c: Candidate; issues: Issue[] }) {
  const { db } = useStore();
  const r = c.resume;
  const docs = Object.values(r?.docs ?? {});
  const hirings = db.hirings.filter((h) => h.candidateId === c.id);
  const pays = db.payments.filter((p) => p.candidateId === c.id);
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Box title="Details">
        <Line k="ID" v={c.id.toUpperCase()} />
        <Line k="Phone" v={c.contact.phone ? <><a href={`tel:${c.contact.phone}`} className="underline">{c.contact.phone}</a>{c.contact.phoneVerified === false && <span className="ml-1 rounded bg-amber-100 px-1.5 text-[11px] font-semibold text-amber-800">mobile not verified</span>}</> : "—"} />
        <Line k="Email" v={c.contact.email ? <a href={`mailto:${c.contact.email}`} className="underline">{c.contact.email}</a> : "—"} />
        <Line k="Role" v={c.role || "—"} />
        <Line k="City" v={c.city || "—"} />
        <Line k="Experience" v={`${c.experienceYears} yrs`} />
        <Line k="Current employer" v={c.contact.currentEmployer || "—"} />
        <Line k="Expected salary" v={c.expectedSalary ? `${inr(c.expectedSalary)}/month` : "—"} />
        <Line k="Notice period" v={r?.noticePeriod || "—"} />
        <Line k="Skills" v={c.skills.join(", ") || "—"} />
        <Line k="Status" v={<span className="inline-flex items-center gap-2"><StatusPill status={c.status} />{c.evaluation && <TierBadge tier={c.evaluation.tier} />}</span>} />
        <Line k="Interview" v={c.slot ? `${c.slot.date} ${c.slot.time}` : "—"} />
        <Line k="Joined site" v={fmtDate(c.createdAt)} />
      </Box>
      <Box title="Resume">
        <p className="whitespace-pre-line text-sm text-slate-700">{r?.summary || <i className="text-slate-400">No summary</i>}</p>
        <p className="mt-3 text-xs font-semibold uppercase text-slate-500">Work history</p>
        {(r?.jobs ?? []).map((j) => <p key={j.id} className="text-sm"><b>{j.title}</b>, {j.company} · {j.from} to {j.to || "now"}{j.verifiedBy && <span className="ml-1 text-emerald-700">✓ verified</span>}</p>)}
        {!r?.jobs?.length && <p className="text-sm text-slate-400">None</p>}
        <p className="mt-3 text-xs font-semibold uppercase text-slate-500">Education</p>
        {(r?.education ?? []).map((e) => <p key={e.id} className="text-sm">{e.degree}, {e.institute} {e.year && `(${e.year})`}</p>)}
        {!r?.education?.length && <p className="text-sm text-slate-400">None</p>}
        <p className="mt-3 text-xs font-semibold uppercase text-slate-500">Documents</p>
        <div className="mt-1 flex flex-wrap gap-2">{docs.map((m) => <DocChip key={m.id} m={m} />)}</div>
        {!docs.length && <p className="text-sm text-slate-400">None uploaded</p>}
        <p className="mt-1 text-xs text-slate-500">{docs.filter((m) => m.kind !== "photo").map((m) => DOC_LABELS[m.kind]).join(", ")}</p>
        <Link href={`/talent/${c.id}`} className="mt-3 inline-block text-sm font-semibold text-amber-700">Open full profile →</Link>
      </Box>
      <div className="space-y-4">
        <Issues issues={issues} />
        <Box title="Activity">
          <Line k="Applications / hirings" v={`${hirings.length}`} />
          {hirings.slice(0, 5).map((h) => <p key={h.id} className="text-xs"><Link href={`/employer/hiring/${h.id}`} className="underline">{h.company}</Link> · {h.stage}</p>)}
          <Line k="Payments" v={pays.length ? inr(pays.reduce((a, p) => a + p.amount, 0)) : "—"} />
          <Line k="Employers asking for a test" v={`${c.verificationRequests}`} />
        </Box>
        <History list={c.notices} />
      </div>
    </div>
  );
}

function CompanyDetail({ co, issues }: { co: Company; issues: Issue[] }) {
  const { db } = useStore();
  const today = todayISO();
  const jobs = db.requirements.filter((r) => r.companyId === co.id);
  const hirings = db.hirings.filter((h) => h.companyId === co.id);
  const pays = db.payments.filter((p) => p.companyId === co.id);
  const unlocks = db.shortlist.filter((x) => x.companyId === co.id && x.status !== "Shortlisted").length;
  const access = companyAccess(co, today);
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Box title="Details">
        <Line k="ID" v={co.id.toUpperCase()} />
        <Line k="Contact person" v={co.contactName || "—"} />
        <Line k="Phone" v={co.phone ? <><a href={`tel:${co.phone}`} className="underline">{co.phone}</a>{co.phoneVerified === false && <span className="ml-1 rounded bg-amber-100 px-1.5 text-[11px] font-semibold text-amber-800">mobile not verified</span>}</> : "—"} />
        <Line k="Email" v={co.email ? <a href={`mailto:${co.email}`} className="underline">{co.email}</a> : "—"} />
        <Line k="GST" v={co.gst || "—"} />
        <Line k="City" v={co.city || "—"} />
        <Line k="Address" v={co.address || "—"} />
        <Line k="Approved" v={co.approved ? "Yes" : "No"} />
        <Line k="Signed up" v={fmtDate(co.joinedAt)} />
        <Line k="Last login" v={co.lastLogin ? fmtDate(co.lastLogin) : "—"} />
      </Box>
      <Box title="Plan and money">
        <Line k="Browsing plan" v={co.subscription ? `${co.subscription.plan}, ${fmtDate(co.subscription.start)} to ${fmtDate(co.subscription.end)}` : "None"} />
        <Line k="Access" v={access ?? "—"} />
        <Line k="Unlocks" v={`${unlocks}`} />
        <Line k="Paid" v={inr(pays.filter((p) => p.paidAt).reduce((a, p) => a + p.amount, 0))} />
        <Line k="Pending" v={inr(pays.filter((p) => !p.paidAt).reduce((a, p) => a + p.amount, 0))} />
        <p className="mt-3 text-xs font-semibold uppercase text-slate-500">Job posts ({jobs.length})</p>
        {jobs.slice(0, 6).map((j) => <p key={j.id} className="text-sm">{j.role} · {j.city} · {j.openings} opening{j.openings > 1 ? "s" : ""} · {j.urgency}</p>)}
        <p className="mt-3 text-xs font-semibold uppercase text-slate-500">Hiring cards ({hirings.length})</p>
        {hirings.slice(0, 6).map((h) => <p key={h.id} className="text-xs"><Link href={`/employer/hiring/${h.id}`} className="underline">{db.candidates.find((c) => c.id === h.candidateId)?.contact.fullName ?? h.candidateId}</Link> · {h.stage}</p>)}
      </Box>
      <div className="space-y-4">
        <Issues issues={issues} />
        <History list={co.notices} />
      </div>
    </div>
  );
}

function Issues({ issues }: { issues: Issue[] }) {
  return (
    <Box title="What to fix">
      {issues.length === 0 && <p className="text-sm text-emerald-700">Nothing missing.</p>}
      <ul className="space-y-1 text-sm">
        {issues.map((i) => <li key={i.key}>{i.ask ? `• ${i.ask}` : <span className="text-slate-500">• {i.label} (for you, not sent)</span>}</li>)}
      </ul>
    </Box>
  );
}
function History({ list }: { list?: { id: string; at: string; subject: string }[] }) {
  return (
    <Box title="Messages sent">
      {!list?.length && <p className="text-sm text-slate-400">None yet</p>}
      {[...(list ?? [])].reverse().slice(0, 8).map((n) => <p key={n.id} className="text-xs"><span className="text-slate-500">{fmtDate(n.at.slice(0, 10))}</span> · {n.subject}</p>)}
    </Box>
  );
}
function Box({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="rounded-2xl bg-white p-4 ring-1 ring-slate-200"><p className="mb-2 text-sm font-bold">{title}</p>{children}</div>;
}
function Line({ k, v }: { k: string; v: React.ReactNode }) {
  return <p className="flex justify-between gap-3 py-0.5 text-sm"><span className="text-slate-500">{k}</span><span className="text-right font-medium">{v}</span></p>;
}
function Stat({ n, l, warn }: { n: string; l: string; warn?: boolean }) {
  return <div className={cx("tile3d rounded-xl p-3 ring-1", warn ? "bg-amber-50 ring-amber-200" : "bg-white ring-slate-200")}><p className="text-xl font-extrabold">{n}</p><p className="text-xs text-slate-500">{l}</p></div>;
}
function Meter({ v }: { v: number }) {
  return (
    <div className="flex items-center gap-2">
      <div className="h-2 w-16 rounded-full bg-slate-100"><div className={cx("h-2 rounded-full", v >= 80 ? "bg-emerald-500" : v >= 50 ? "bg-amber-400" : "bg-rose-400")} style={{ width: `${v}%` }} /></div>
      <span className="text-xs font-semibold">{v}%</span>
    </div>
  );
}
function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button onClick={onClick} className={cx("rounded-full px-3 py-1 text-xs font-semibold ring-1", on ? "bg-slate-900 text-white ring-slate-900" : "bg-white text-slate-700 ring-slate-200 hover:bg-slate-50")}>{children}</button>;
}
