"use client";
import Link from "next/link";
import { RoleOptions } from "@/components/RoleOptions";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { SALARY_SLABS, courseById, slabById, BRAND } from "@/lib/config";
import { SCORE_LABELS, SKILLS, type Candidate, type ScoreKey, type Skill } from "@/lib/types";
import { fmtDate, inr, sharePath } from "@/lib/format";
import { Button, Card, PostedAgo, ScoreBar, SkillTag, StatusPill, TierBadge, cx } from "@/components/ui";
import { SlotPicker } from "@/components/SlotPicker";
import { StagePill } from "@/components/HiringRoom";
import { IJoinedCard } from "@/components/JoinTracker";
import { MyPayRequests } from "@/components/MyPayRequests";
import { fmtSlot, nextAction } from "@/lib/hiring";
import { resumeStrength } from "@/lib/resumeStrength";
import type { DbState } from "@/lib/types";

const PREP = [
  "Keep Tally or Busy open with a sample company",
  "Have one month's GSTR-1 and GSTR-3B ready to walk through",
  "Revise TDS sections 194C, 194J, 194I and due dates",
  "Prepare a bank reconciliation example",
  "Be ready to explain one month-end or year-end closing you did",
  "Stable internet, camera on, screen sharing tested",
];

function strength(c: Candidate) {
  const checks: [string, boolean][] = [
    ["Basic details", !!(c.contact.fullName && c.contact.phone && c.contact.email)],
    ["ID photo added", !!c.resume?.photoDocId],
    ["Resume: education added", (c.resume?.education.length ?? 0) > 0],
    ["Resume: work history added", (c.resume?.jobs.length ?? 0) > 0],
    ["Certificates / letters uploaded", Object.keys(c.resume?.docs ?? {}).length > 0],
    ["3+ skills added", c.skills.length >= 3],
    ["Current employer added", !!c.contact.currentEmployer],
    ["Interview booked or done", c.status !== "Untested"],
    ["Badge earned", c.status === "Tested" || !!c.evaluation],
  ];
  return { pct: Math.round((checks.filter((x) => x[1]).length / checks.length) * 100), checks };
}

export default function Dashboard() {
  const { ready, me, db, signInAs, setGapMode, requestRetest, updateCandidate, enroll, pendingPay } = useStore();
  const [editing, setEditing] = useState(false);
  if (!ready) return null;

  if (!me) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="rounded-[2rem] bg-slate-950 p-10 text-center text-white">
          <h1 className="text-3xl font-extrabold">Your accountant dashboard</h1>
          <p className="mt-2 text-slate-300">Track your badge, market salary standard, interview and job matches in one place.</p>
          <Link href="/candidate/onboarding" className="mt-6 inline-flex rounded-full bg-amber-400 px-6 py-3 font-semibold text-slate-950">Create my free profile</Link>
        </div>
        {db.demoMode && <Card>
          <p className="mb-3 text-sm font-semibold text-slate-700">Demo: view as a sample accountant</p>
          <div className="flex flex-wrap gap-2">
            {db.demoAccounts.filter((a) => a.role === "candidate").map((a) => (
              <Button key={a.id} variant="secondary" onClick={() => signInAs(a.id)}>{a.title}</Button>
            ))}
          </div>
        </Card>}
      </div>
    );
  }

  const ev = me.evaluation;
  const slab = slabById(ev?.slabId);
  const { pct, checks } = strength(me);
  const shortlists = db.shortlist.filter((s) => s.candidateId === me.id).length;
  // Real numbers only: companies currently talking to this job seeker.
  const activeCards = db.hirings.filter((h) => h.candidateId === me.id && h.stage !== "Not selected" && h.stage !== "Withdrawn").length;
  const gapsOpen = me.gaps.filter((g) => g.mode !== "completed");
  const allGapsDone = me.gaps.length > 0 && gapsOpen.length === 0;
  const mySlabIdx = SALARY_SLABS.findIndex((s) => s.id === ev?.slabId);
  const jobs = (db.requirements ?? []).map((r) => {
    const skillHit = r.skills.filter((s) => me.skills.includes(s)).length;
    const tierOk = r.tier === "Any" || (ev && ["Starting", "Mid", "Top"].indexOf(ev.tier) >= ["Starting", "Mid", "Top"].indexOf(r.tier));
    const slabOk = SALARY_SLABS.find((s) => s.id === r.slabId)!.max >= me.expectedSalary;
    const score = Math.round(((skillHit / r.skills.length) * 60) + (tierOk ? 20 : 0) + (slabOk ? 20 : 0));
    return { r, score };
  }).sort((a, b) => b.score - a.score);
  const prepDone = me.prepDone ?? [];

  const steps = [
    { label: "Profile created", done: true, date: me.createdAt },
    { label: "Interview booked", done: !!me.slot || !!ev, date: me.slot?.date },
    { label: "Badge earned", done: !!ev, date: ev?.date },
    { label: "Skill gaps closed", done: me.gaps.length === 0 ? !!ev : allGapsDone },
    { label: "Hired", done: db.shortlist.some((s) => s.candidateId === me.id && s.status === "Hired") || db.hirings.some((h) => h.candidateId === me.id && h.stage === "Joined") },
  ];

  const next = doNext(me, db);

  return (
    <div className="space-y-6">
      {/* The one step that matters most right now */}
      {next && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-orange-300 bg-orange-50 p-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-orange-700">Do this next</p>
            <p className="mt-1 text-base font-bold text-slate-900 sm:text-lg">{next.text}</p>
          </div>
          <Link href={next.href} className="inline-flex min-h-11 items-center rounded-full bg-gradient-to-r from-amber-400 to-orange-500 px-5 text-sm font-bold text-slate-950">{next.cta}</Link>
        </div>
      )}

      {/* Header */}
      <section className="relative overflow-hidden rounded-[2rem] bg-slate-950 p-6 text-white sm:p-10">
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-amber-500/25 blur-3xl" />
        <div className="relative flex flex-wrap items-start justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-2xl font-extrabold text-slate-950">
              {me.contact.fullName.split(" ").map((x) => x[0]).slice(0, 2).join("")}
            </div>
            <div>
              <p className="text-sm text-slate-400">Welcome back</p>
              <h1 className="text-2xl font-extrabold sm:text-3xl">{me.contact.fullName}</h1>
              <p className="text-sm text-slate-400">{me.role} · {me.experienceYears} yrs · {me.city} · ID {me.id.toUpperCase()}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill status={me.status} />
            {ev && <TierBadge tier={ev.tier} />}
            <button onClick={() => setEditing(!editing)} className="rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-white/25 hover:bg-white/10">{editing ? "Close editor" : "Edit profile"}</button>
            
          </div>
        </div>
        <div className="relative mt-6 grid grid-cols-2 gap-3 sm:mt-8 sm:grid-cols-4">
          <Stat n={inr(me.expectedSalary)} l="Expected in-hand salary" />
          <Stat n={String(activeCards)} l="Active hiring cards" />
          <Stat n={String(shortlists + me.verificationRequests)} l="Employers interested" />
          <Stat n={`${pct}%`} l="Profile strength" />
        </div>
      </section>

      {editing && <EditProfile c={me} onSave={(p) => { updateCandidate(me.id, p); setEditing(false); }} />}

      <MyPayRequests />

      {/* Timeline */}
      <Card>
        <div className="grid gap-4 sm:grid-cols-5">
          {steps.map((s, i) => (
            <div key={s.label} className="flex items-center gap-3 sm:flex-col sm:items-start">
              <span className={cx("grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-bold", s.done ? "bg-emerald-500 text-white" : "bg-slate-100 text-slate-400")}>{s.done ? "✓" : i + 1}</span>
              <div>
                <p className={cx("text-sm font-semibold", !s.done && "text-slate-400")}>{s.label}</p>
                {s.done && s.date && <p className="text-xs text-slate-500">{fmtDate(s.date)}</p>}
              </div>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <IJoinedCard />
          {/* Interviews & offers */}
          {db.hirings.some((h) => h.candidateId === me.id) && (
            <Card>
              <h2 className="text-lg font-bold">Interviews &amp; offers</h2>
              <ul className="mt-3 space-y-2">
                {db.hirings.filter((h) => h.candidateId === me.id).map((h) => {
                  const todo = nextAction(h).candidate;
                  const conf = h.slots.find((x) => x.round === h.round && x.status === "confirmed");
                  return (
                    <li key={h.id}>
                      <Link href={`/candidate/hiring/${h.id}`} className={cx("flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 transition hover:border-slate-400", todo ? "border-amber-300 bg-amber-50" : "border-slate-200")}>
                        <div>
                          <p className="font-semibold">{h.company}</p>
                          <p className="text-sm text-slate-500">{h.role}{conf && h.stage === "Interview confirmed" ? ` · Interview ${fmtSlot(conf)} · ${conf.mode}` : ""}</p>
                          {todo && <p className="mt-1 text-sm font-semibold text-amber-800">Action needed: {todo}</p>}
                        </div>
                        <div className="flex items-center gap-2">
                          <StagePill stage={h.stage} />
                          {h.messages.length > 0 && <span className="text-xs text-slate-500">💬 {h.messages.length}</span>}
                          <span className="text-slate-400">→</span>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </Card>
          )}

          {/* Main status card */}
          {me.status === "Tested" && ev && slab ? (
            <Card>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-bold">Your evaluation</h2>
                <p className="text-xs text-slate-500">{fmtDate(ev.date)} · by {ev.evaluator}</p>
              </div>
              <p className="mt-3 rounded-2xl bg-slate-50 p-4 text-sm text-slate-700">“{ev.notes}”</p>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                {(Object.keys(SCORE_LABELS) as ScoreKey[]).map((k) => <ScoreBar key={k} label={SCORE_LABELS[k]} value={ev.scores[k]} />)}
              </div>
            </Card>
          ) : me.status === "Pending Review" && me.slot ? (
            <Card className="border-orange-200">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase text-orange-700">Interview booked</p>
                  <p className="mt-1 text-3xl font-extrabold">{fmtDate(me.slot.date)} · {me.slot.time}</p>
                  <p className="mt-1 text-sm text-slate-500">45 min live observation on video. Badge within 24 hours.</p>
                </div>
                <Button variant="secondary" onClick={() => updateCandidate(me.id, { slot: undefined, status: me.evaluation ? "Tested" : "Untested" })}>Cancel slot</Button>
              </div>
            </Card>
          ) : (
            <Card className="scroll-mt-24">
              <h2 id="book-test" className="scroll-mt-24 text-lg font-bold">Book your live interview</h2>
              <p className="mb-4 mt-1 text-sm text-slate-600">You&apos;re <b>Untested</b>. Employers can&apos;t see your name or contact yet. Get tested to earn a badge and see the market salary standard for your profile.</p>
              <SlotPicker candidateId={me.id} />
            </Card>
          )}

          {/* Prep checklist */}
          {me.status !== "Tested" && (
            <Card>
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold">Interview prep checklist</h2>
                <span className="text-sm text-slate-500">{prepDone.length}/{PREP.length} ready</span>
              </div>
              <ul className="mt-3 space-y-2">
                {PREP.map((p) => {
                  const on = prepDone.includes(p);
                  return (
                    <li key={p}>
                      <button onClick={() => updateCandidate(me.id, { prepDone: on ? prepDone.filter((x) => x !== p) : [...prepDone, p] })}
                        className={cx("flex w-full items-center gap-3 rounded-xl p-3 text-left text-sm ring-1", on ? "bg-emerald-50 ring-emerald-200" : "ring-slate-200 hover:bg-slate-50")}>
                        <span className={cx("grid h-5 w-5 shrink-0 place-items-center rounded-md text-xs", on ? "bg-emerald-500 text-white" : "ring-1 ring-slate-300")}>{on && "✓"}</span>
                        <span className={on ? "text-slate-500 line-through" : ""}>{p}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </Card>
          )}

          {/* Skill gaps */}
          {me.gaps.length > 0 && (
            <Card>
              <h2 className="text-lg font-bold">Upgrade your badge</h2>
              <p className="mt-1 text-sm text-slate-600">Finish these modules, then request a re-test to move up a tier.</p>
              <div className="mt-4 space-y-3">
                {me.gaps.map((g) => {
                  const c = courseById(g.courseId);
                  return (
                    <div key={g.courseId} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 p-4">
                      <div>
                        <p className="font-semibold">{c.title} <span className="text-xs font-normal text-slate-500">· {c.hours} hrs</span></p>
                        <p className="text-sm text-slate-500">{c.covers}</p>
                      </div>
                      {g.mode === "completed" ? <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">✓ Completed</span> : g.mode === "not-started" ? (
                        <div className="flex gap-2">
                          <Button variant="secondary" onClick={() => setGapMode(me.id, g.courseId, "self-study")}>Self-study</Button>
                          <Button variant="gold" onClick={() => enroll(g.courseId)}>{pendingPay("enroll", [g.courseId]) ? "Payment pending · Enter UTR" : `Enrol${c.price ? ` · ₹${c.price}` : " · Free"}`}</Button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-slate-500">{g.mode === "enrolled" ? "Enrolled" : "Self-studying"}</span>
                          {g.mode === "enrolled"
                            ? <Link href="/learn" className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white">Continue course</Link>
                            : <Button onClick={() => setGapMode(me.id, g.courseId, "completed")}>Mark complete</Button>}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50 p-4">
                <p className="text-sm text-slate-600">{me.retestRequested ? "Re-test requested. Pick a slot below." : allGapsDone ? "All done. You're ready for a re-test." : `${gapsOpen.length} module(s) left before re-test.`}</p>
                <Button disabled={!allGapsDone || me.retestRequested} onClick={() => requestRetest(me.id)}>Request re-test</Button>
              </div>
              {me.retestRequested && <div className="mt-4"><SlotPicker candidateId={me.id} /></div>}
            </Card>
          )}

          {/* Job matches */}
          <Card>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Jobs matching your profile</h2>
              <Link href="/jobs" className="text-sm font-semibold text-amber-700">All jobs &amp; apply →</Link>
            </div>
            <ul className="mt-4 space-y-3">
              {jobs.slice(0, 3).map(({ r, score }) => (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 p-4">
                  <div>
                    <p className="flex flex-wrap items-center gap-2 font-semibold">{r.role} · {r.company} <PostedAgo date={r.createdAt} /></p>
                    <p className="text-sm text-slate-500">{r.city} · {SALARY_SLABS.find((s) => s.id === r.slabId)?.label} · {r.openings} opening{r.openings > 1 ? "s" : ""} · {r.urgency}</p>
                    <div className="mt-2 flex flex-wrap gap-1">{r.skills.map((s) => <SkillTag key={s} on={me.skills.includes(s)}>{s}</SkillTag>)}</div>
                  </div>
                  <div className="text-right">
                    <p className={cx("text-2xl font-extrabold", score >= 80 ? "text-emerald-600" : score >= 50 ? "text-amber-600" : "text-slate-400")}>{score}%</p>
                    <p className="text-xs text-slate-500">match</p>
                  </div>
                </li>
              ))}
            </ul>
            {me.status !== "Tested" && <p className="mt-3 text-xs text-slate-500">Employers only see tested profiles in full. Get your badge to be put forward for these roles.</p>}
          </Card>
        </div>

        {/* Sidebar */}
        <aside className="space-y-6">
          {ev && slab && (
            <div className="rounded-3xl bg-gradient-to-br from-emerald-600 to-teal-700 p-6 text-white">
              <p className="text-xs font-semibold uppercase text-emerald-100">{BRAND} verified</p>
              <p className="mt-2 text-xl font-extrabold">{ev.tier} badge · {me.role}</p>
              <p className="mt-1 text-emerald-50">{slab.label}</p>
              <p className="mt-4 text-xs text-emerald-100">Share your resume link with companies on WhatsApp, LinkedIn or email.</p>
              <button onClick={() => navigator.clipboard?.writeText(`${location.origin}${sharePath(me)}`)} className="mt-3 w-full rounded-full bg-white px-4 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-50">Copy resume link</button>
            </div>
          )}

          <ResumeCard c={me} />

          <Card>
            <div className="flex items-center justify-between">
              <h2 className="font-bold">Profile strength</h2>
              <span className="text-sm font-bold">{pct}%</span>
            </div>
            <div className="mt-2 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-gradient-to-r from-amber-400 to-emerald-500" style={{ width: `${pct}%` }} /></div>
            <ul className="mt-4 space-y-1.5 text-sm">
              {checks.map(([l, ok]) => <li key={l} className={ok ? "text-slate-700" : "text-slate-400"}>{ok ? "✓" : "○"} {l}</li>)}
            </ul>
          </Card>

          <Card>
            <h2 className="font-bold">Your salary vs market</h2>
            <p className="mt-1 text-xs text-slate-500">Market standards are for reference. Your expected in-hand salary is your own figure.</p>
            <div className="mt-4 space-y-2">
              {SALARY_SLABS.map((s, i) => (
                <div key={s.id} className={cx("flex items-center justify-between rounded-xl px-3 py-2 text-sm", i === mySlabIdx ? "bg-emerald-50 font-semibold text-emerald-900 ring-1 ring-emerald-200" : me.expectedSalary >= s.min && me.expectedSalary < s.max ? "bg-amber-50 font-semibold text-amber-900 ring-1 ring-amber-200" : "text-slate-500")}>
                  <span>{s.label.replace(" / month", "")}</span>
                  <span>{[i === mySlabIdx && "Market standard for you", me.expectedSalary >= s.min && me.expectedSalary < s.max && "Your ask"].filter(Boolean).join(" · ")}</span>
                </div>
              ))}
            </div>
            <Link href="/salary" className="mt-3 block text-sm font-semibold text-amber-700">Open Salary Guide →</Link>
          </Card>

          <Card>
            <h2 className="font-bold">Public preview</h2>
            <p className="mt-1 text-xs text-slate-500">What employers see. Your name, phone, email, resume and employer stay hidden.</p>
            <div className="mt-3 flex flex-wrap gap-1.5">{me.skills.map((s) => <SkillTag key={s}>{s}</SkillTag>)}</div>
            <Link href={`/talent/${me.id}`} className="mt-3 block text-sm font-semibold text-amber-700">View as employer →</Link>
          </Card>
        </aside>
      </div>
    </div>
  );
}

function ResumeCard({ c }: { c: Candidate }) {
  const docs = Object.values(c.resume?.docs ?? {});
  const verified = docs.filter((d) => d.verified).length;
  return (
    <Card>
      <h2 className="font-bold">Resume &amp; documents</h2>
      <p className="mt-1 text-xs text-slate-500">Auto-built from your details. Documents stay ready for your next job.</p>
      <div className="mt-4 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl bg-slate-50 p-2"><p className="text-lg font-extrabold">{c.resume?.jobs.length ?? 0}</p><p className="text-[11px] text-slate-500">jobs</p></div>
        <div className="rounded-xl bg-slate-50 p-2"><p className="text-lg font-extrabold">{docs.length}</p><p className="text-[11px] text-slate-500">documents</p></div>
        <div className="rounded-xl bg-emerald-50 p-2"><p className="text-lg font-extrabold text-emerald-700">{verified}</p><p className="text-[11px] text-slate-500">verified</p></div>
      </div>
      <Link href="/candidate/resume" className="mt-4 block rounded-full bg-slate-900 px-4 py-2 text-center text-sm font-semibold text-white hover:bg-slate-700">{c.resume ? "Edit resume & documents" : "Build my resume"}</Link>
      {c.resume && <Link href={sharePath(c)} className="mt-2 block text-center text-sm font-semibold text-amber-700">View my shareable link →</Link>}
    </Card>
  );
}

function Stat({ n, l }: { n: string; l: string }) {
  return (
    <div className="rounded-2xl bg-white/5 p-4 ring-1 ring-white/10">
      <p className="text-xl font-extrabold">{n}</p>
      <p className="text-xs text-slate-400">{l}</p>
    </div>
  );
}

function EditProfile({ c, onSave }: { c: Candidate; onSave: (p: Partial<Candidate>) => void }) {
  const [f, setF] = useState({ city: c.city, role: c.role, experienceYears: c.experienceYears, expectedSalary: c.expectedSalary, skills: c.skills, phone: c.contact.phone, email: c.contact.email, currentEmployer: c.contact.currentEmployer });
  return (
    <Card className="space-y-4">
      <h2 className="text-lg font-bold">Edit profile</h2>
      <div className="grid gap-3 sm:grid-cols-3">
        <L label="Role"><select value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}><RoleOptions current={f.role} /></select></L>
        <L label="City"><input value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} /></L>
        <L label="Experience (yrs)"><input type="number" value={f.experienceYears} onChange={(e) => setF({ ...f, experienceYears: Number(e.target.value) })} /></L>
        <L label="Expected in-hand salary (₹/mo)"><input type="number" step={1000} value={f.expectedSalary} onChange={(e) => setF({ ...f, expectedSalary: Number(e.target.value) })} /></L>
        <L label="Mobile (private)"><input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></L>
        <L label="Email (private)"><input value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></L>
        <L label="Current employer (private)"><input value={f.currentEmployer} onChange={(e) => setF({ ...f, currentEmployer: e.target.value })} /></L>
      </div>
      <L label={c.status === "Tested" ? "Skills (locked after your test)" : "Skills"}>
        <div className="flex flex-wrap gap-2">
          {SKILLS.map((s: Skill) => (
            <button key={s} type="button" disabled={c.status === "Tested"} onClick={() => setF({ ...f, skills: f.skills.includes(s) ? f.skills.filter((x) => x !== s) : [...f.skills, s] })}
              className={cx("rounded-full px-3 py-1 text-sm ring-1", f.skills.includes(s) ? "bg-slate-900 text-white ring-slate-900" : "bg-white ring-slate-300")}>{s}</button>
          ))}
        </div>
      </L>
      {c.status === "Tested" && <p className="text-xs text-slate-500">Your tested skills and badge are locked. To change them, request a re-test from your dashboard.</p>}
      <div className="flex justify-end">
        <Button onClick={() => { const { phone, email, currentEmployer, ...pub } = f; onSave({ ...pub, ...(c.status === "Tested" ? { skills: c.skills } : {}), contact: { ...c.contact, phone, email, currentEmployer } }); }}>Save changes</Button>
      </div>
    </Card>
  );
}

function L({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="flex flex-col gap-1.5"><label>{label}</label>{children}</div>;
}

/** Picks the single most useful next step for the job seeker's home page. */
function doNext(me: Candidate, db: DbState): { text: string; cta: string; href: string } | undefined {
  const waiting = db.hirings.find((h) => h.candidateId === me.id && ["Interview proposed", "Offer sent", "Offer accepted"].includes(h.stage) && nextAction(h).candidate && !(h.stage === "Offer accepted" && h.docsShared));
  if (waiting) return { text: `${waiting.company}: ${nextAction(waiting).candidate}`, cta: "Open", href: `/candidate/hiring/${waiting.id}` };
  if (!me.resume) return { text: "Build your resume. It takes about 5 minutes.", cta: "Build resume", href: "/candidate/resume" };
  if (me.status === "Untested" && !me.slot) return { text: "Book your live interview to earn a verified badge", cta: "Book interview", href: "#book-test" };
  const todo = resumeStrength(me, me.resume).items.find((i) => !i.done);
  if (todo) return { text: `${todo.label} to make your resume stronger`, cta: "Do it now", href: "/candidate/resume" };
  return { text: "See the jobs that match your skills", cta: "See jobs", href: "/jobs" };
}
