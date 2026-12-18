"use client";
import Link from "next/link";
import { RoleOptions } from "@/components/RoleOptions";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { SALARY_SLABS, courseById, slabById } from "@/lib/config";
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
  const [copied, setCopied] = useState(false);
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

  const hirings = db.hirings.filter((h) => h.candidateId === me.id);
  const goodJobs = jobs.filter((j) => j.score >= 50).length;
  const docsCount = Object.keys(me.resume?.docs ?? {}).length;
  const initials = me.contact.fullName.split(" ").map((x) => x[0]).slice(0, 2).join("");
  const avg = ev ? (Object.values(ev.scores).reduce((a, b) => a + b, 0) / Object.values(ev.scores).length).toFixed(1) : "";
  const copyLink = () => { navigator.clipboard?.writeText(`${location.origin}${sharePath(me)}`); setCopied(true); setTimeout(() => setCopied(false), 1800); };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {/* 3D profile card */}
      <TiltCard>
        <div className="flex items-start gap-4">
          <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-amber-300 via-amber-400 to-orange-500 text-2xl font-extrabold text-slate-950 shadow-[0_8px_20px_-6px_rgba(251,146,60,.8),inset_0_2px_0_rgba(255,255,255,.5)]">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
                        <h1 className="truncate text-2xl font-extrabold sm:text-3xl">{me.contact.fullName}</h1>
            <p className="truncate text-sm text-slate-400">{me.role} · {me.experienceYears} yrs · {me.city}</p>
            <p className="text-[11px] text-slate-500">ID {me.id.toUpperCase()}</p>
          </div>
          <Ring pct={pct} />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <StatusPill status={me.status} />
          {ev && <TierBadge tier={ev.tier} />}
          <button onClick={() => setEditing(!editing)} className="ml-auto grid h-9 min-w-9 place-items-center rounded-full px-3 text-xs font-semibold ring-1 ring-white/25 hover:bg-white/10">{editing ? "Close" : "✎ Edit"}</button>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
          <Stat n={inr(me.expectedSalary)} l="Your expected in-hand" />
          <Stat n={String(activeCards)} l="Companies talking" />
          <Stat n={String(shortlists + me.verificationRequests)} l="Employers interested" />
        </div>
      </TiltCard>

      {/* Quick actions */}
      <div className="grid grid-cols-4 gap-2 sm:gap-3">
        <Tile href="/jobs" icon="💼" n={goodJobs} label="Jobs for you" tone="from-sky-400 to-blue-600" />
        <Tile href={hirings[0] ? `/candidate/hiring/${hirings[0].id}` : "/jobs"} icon="🤝" n={activeCards} label="Interviews" tone="from-violet-400 to-purple-600" />
        <Tile href="/candidate/documents" icon="📁" n={docsCount} label="Documents" tone="from-emerald-400 to-teal-600" />
        {me.resume
          ? <Tile onClick={copyLink} icon={copied ? "✓" : "🔗"} label={copied ? "Copied!" : "Copy resume link"} tone="from-amber-300 to-orange-500" />
          : <Tile href="/candidate/resume" icon="📝" label="Build resume" tone="from-amber-300 to-orange-500" />}
      </div>

      {/* The one step that matters most right now */}
      {next && (
        <div className="rise flex items-center justify-between gap-3 rounded-3xl bg-gradient-to-br from-amber-50 to-orange-100 p-4 sm:p-5 shadow-[0_10px_30px_-12px_rgba(249,115,22,.45)] ring-1 ring-orange-200">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-orange-700">Do this next</p>
            <p className="mt-0.5 text-sm font-bold text-slate-900 sm:text-lg">{next.text}</p>
          </div>
          <Link href={next.href} className="btn3d inline-flex min-h-11 shrink-0 items-center rounded-full bg-gradient-to-b from-amber-300 to-orange-500 px-5 text-sm font-bold text-slate-950">{next.cta} →</Link>
        </div>
      )}

      {editing && <EditProfile c={me} onSave={(p) => { updateCandidate(me.id, p); setEditing(false); }} />}

      <MyPayRequests />

      {/* Journey: one compact line */}
      <div className="rise rounded-3xl bg-white p-4 shadow-[0_8px_24px_-16px_rgba(15,23,42,.35)] ring-1 ring-slate-200 sm:p-5">
        <ol className="flex items-start">
          {steps.map((s, i) => (
            <li key={s.label} className="relative flex flex-1 flex-col items-center text-center">
              {i > 0 && <span className={cx("absolute right-1/2 top-4 h-1 w-full -translate-y-1/2 rounded-full", s.done ? "bg-emerald-400" : "bg-slate-200")} />}
              <span className={cx("relative z-10 grid h-8 w-8 place-items-center rounded-full text-sm font-bold", s.done ? "bg-gradient-to-b from-emerald-400 to-emerald-600 text-white shadow-[0_4px_10px_-2px_rgba(16,185,129,.6)]" : "bg-slate-100 text-slate-400 ring-1 ring-slate-200")}>{s.done ? "✓" : i + 1}</span>
              <span className={cx("mt-1.5 text-[11px] font-semibold leading-tight sm:text-xs", !s.done && "text-slate-400")}>{s.label}</span>
            </li>
          ))}
        </ol>
      </div>

      {/* Interviews & offers */}
      {hirings.length > 0 && (
        <Fold title="Interviews & offers" note={`${hirings.length}`} open>
          <ul className="space-y-2">
            {hirings.map((h) => {
              const todo = nextAction(h).candidate;
              const conf = h.slots.find((x) => x.round === h.round && x.status === "confirmed");
              return (
                <li key={h.id}>
                  <Link href={`/candidate/hiring/${h.id}`} className={cx("flex items-center justify-between gap-3 rounded-2xl border p-4 transition hover:-translate-y-0.5 hover:shadow-md", todo ? "border-amber-300 bg-amber-50" : "border-slate-200")}>
                    <div className="min-w-0">
                      <p className="font-semibold">{h.company}</p>
                      <p className="text-sm text-slate-500">{h.role}{conf && h.stage === "Interview confirmed" ? ` · ${fmtSlot(conf)} · ${conf.mode}` : ""}</p>
                      {todo && <p className="mt-1 text-sm font-semibold text-amber-800">{todo}</p>}
                      <div className="mt-2 flex items-center gap-2"><StagePill stage={h.stage} />{h.messages.length > 0 && <span className="text-xs text-slate-500">💬 {h.messages.length}</span>}</div>
                    </div>
                    <span className="text-xl text-slate-400">›</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Fold>
      )}

      {/* Interview booking / booked */}
      {me.status === "Pending Review" && me.slot ? (
        <div className="rise flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-white p-5 ring-1 ring-orange-200">
          <div>
            <p className="text-xs font-semibold uppercase text-orange-700">Interview booked</p>
            <p className="mt-1 text-2xl font-extrabold">{fmtDate(me.slot.date)} · {me.slot.time}</p>
            <p className="mt-1 text-sm text-slate-500">45 min live observation on video. Badge within 24 hours.</p>
          </div>
          <Button variant="secondary" onClick={() => updateCandidate(me.id, { slot: undefined, status: me.evaluation ? "Tested" : "Untested" })}>Cancel slot</Button>
        </div>
      ) : !(me.status === "Tested" && ev) && (
        <Fold title="Book your live interview" note="Get your badge" open id="book-test">
          <p className="mb-4 text-sm text-slate-600">You&apos;re <b>Untested</b>. Employers can&apos;t see your name or contact yet. Get tested to earn a badge and see the market salary standard for your profile.</p>
          <SlotPicker candidateId={me.id} />
        </Fold>
      )}

      {/* Job matches */}
      <Fold title="Jobs matching you" note={`${goodJobs} good`} open>
        <ul className="space-y-2">
          {jobs.slice(0, 3).map(({ r, score }) => (
            <li key={r.id}>
              <Link href="/jobs" className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 p-4 transition hover:-translate-y-0.5 hover:shadow-md">
                <div className="min-w-0">
                  <p className="font-semibold">{r.role} · {r.company}</p>
                  <p className="text-sm text-slate-500">{r.city} · {SALARY_SLABS.find((s) => s.id === r.slabId)?.label}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-1"><PostedAgo date={r.createdAt} />{r.skills.map((s) => <SkillTag key={s} on={me.skills.includes(s)}>{s}</SkillTag>)}</div>
                </div>
                <span className={cx("grid h-14 w-14 shrink-0 place-items-center rounded-2xl text-base font-extrabold", score >= 80 ? "bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200" : score >= 50 ? "bg-amber-50 text-amber-600 ring-1 ring-amber-200" : "bg-slate-50 text-slate-400 ring-1 ring-slate-200")}>{score}%</span>
              </Link>
            </li>
          ))}
        </ul>
        <Link href="/jobs" className="mt-3 block text-center text-sm font-semibold text-orange-600">See all jobs and apply →</Link>
        {me.status !== "Tested" && <p className="mt-2 text-xs text-slate-500">Employers only see tested profiles in full. Get your badge to be put forward for these roles.</p>}
      </Fold>

      <IJoinedCard />

      {/* Evaluation */}
      {me.status === "Tested" && ev && slab && (
        <Fold title="Your evaluation" note={`${ev.tier} badge · ${avg}/5`}>
          <p className="text-xs text-slate-500">{fmtDate(ev.date)} · by {ev.evaluator} · market standard {slab.label}</p>
          <p className="mt-3 rounded-2xl bg-slate-50 p-4 text-sm text-slate-700">“{ev.notes}”</p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {(Object.keys(SCORE_LABELS) as ScoreKey[]).map((k) => <ScoreBar key={k} label={SCORE_LABELS[k]} value={ev.scores[k]} />)}
          </div>
        </Fold>
      )}

      {/* Prep checklist */}
      {me.status !== "Tested" && (
        <Fold title="Interview prep checklist" note={`${prepDone.length}/${PREP.length} ready`}>
          <ul className="space-y-2">
            {PREP.map((p) => {
              const on = prepDone.includes(p);
              return (
                <li key={p}>
                  <button onClick={() => updateCandidate(me.id, { prepDone: on ? prepDone.filter((x) => x !== p) : [...prepDone, p] })}
                    className={cx("flex min-h-11 w-full items-center gap-3 rounded-xl p-3 text-left text-sm ring-1", on ? "bg-emerald-50 ring-emerald-200" : "ring-slate-200 hover:bg-slate-50")}>
                    <span className={cx("grid h-5 w-5 shrink-0 place-items-center rounded-md text-xs", on ? "bg-emerald-500 text-white" : "ring-1 ring-slate-300")}>{on && "✓"}</span>
                    <span className={on ? "text-slate-500 line-through" : ""}>{p}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Fold>
      )}

      {/* Skill gaps */}
      {me.gaps.length > 0 && (
        <Fold title="Upgrade your badge" note={allGapsDone ? "Ready for re-test" : `${gapsOpen.length} left`} open={me.retestRequested}>
          <p className="text-sm text-slate-600">Finish these modules, then request a re-test to move up a tier.</p>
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
        </Fold>
      )}

      {/* Resume */}
      <Fold title="Resume & documents" note={me.resume ? `${me.resume.jobs.length} jobs · ${docsCount} docs` : "Not built yet"}>
        <ResumeCard c={me} />
      </Fold>

      {/* Profile strength */}
      <Fold title="Profile strength" note={`${pct}%`}>
        <div className="h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-gradient-to-r from-amber-400 to-emerald-500" style={{ width: `${pct}%` }} /></div>
        <ul className="mt-4 grid gap-1.5 text-sm sm:grid-cols-2">
          {checks.map(([l, ok]) => <li key={l} className={ok ? "text-slate-700" : "text-slate-400"}>{ok ? "✓" : "○"} {l}</li>)}
        </ul>
      </Fold>

      {/* Salary vs market */}
      <Fold title="Your salary vs market" note={inr(me.expectedSalary)}>
        <p className="text-xs text-slate-500">Market standards are for reference. Your expected in-hand salary is your own figure.</p>
        <div className="mt-3 space-y-2">
          {SALARY_SLABS.map((s, i) => (
            <div key={s.id} className={cx("flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm", i === mySlabIdx ? "bg-emerald-50 font-semibold text-emerald-900 ring-1 ring-emerald-200" : me.expectedSalary >= s.min && me.expectedSalary < s.max ? "bg-amber-50 font-semibold text-amber-900 ring-1 ring-amber-200" : "text-slate-500")}>
              <span>{s.label.replace(" / month", "")}</span>
              <span className="text-right">{[i === mySlabIdx && "Market standard for you", me.expectedSalary >= s.min && me.expectedSalary < s.max && "Your ask"].filter(Boolean).join(" · ")}</span>
            </div>
          ))}
        </div>
        <Link href="/salary" className="mt-3 block text-sm font-semibold text-orange-600">Open Salary Guide →</Link>
      </Fold>

      {/* Public preview */}
      <Fold title="What employers see" note="Public preview">
        <p className="text-xs text-slate-500">Your name, phone, email, resume and employer stay hidden.</p>
        <div className="mt-3 flex flex-wrap gap-1.5">{me.skills.map((s) => <SkillTag key={s}>{s}</SkillTag>)}</div>
        <Link href={`/talent/${me.id}`} className="mt-3 block text-sm font-semibold text-orange-600">View as employer →</Link>
      </Fold>
    </div>
  );
}

/** Profile card with depth: tilts toward the finger/mouse, floats gently, glossy light. */
function TiltCard({ children }: { children: React.ReactNode }) {
  const [t, setT] = useState({ x: 0, y: 0 });
  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setT({ x: ((e.clientY - r.top) / r.height - 0.5) * -8, y: ((e.clientX - r.left) / r.width - 0.5) * 10 });
  };
  return (
    <div className="[perspective:1200px]">
      <section onPointerMove={move} onPointerLeave={() => setT({ x: 0, y: 0 })}
        style={{ transform: `rotateX(${t.x}deg) rotateY(${t.y}deg)` }}
        className="float3d relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950 p-5 text-white shadow-[0_30px_60px_-25px_rgba(15,23,42,.9),0_12px_24px_-12px_rgba(249,115,22,.35),inset_0_1px_0_rgba(255,255,255,.12)] transition-transform duration-200 ease-out sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-amber-500/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-10 h-56 w-56 rounded-full bg-orange-600/20 blur-3xl" />
        <div className="shine pointer-events-none absolute inset-0" />
        <div className="relative">{children}</div>
      </section>
    </div>
  );
}

/** Round progress ring for profile strength. */
function Ring({ pct }: { pct: number }) {
  return (
    <div className="relative grid h-16 w-16 shrink-0 place-items-center rounded-full shadow-[0_6px_16px_-4px_rgba(0,0,0,.6)]"
      style={{ background: `conic-gradient(#fbbf24 0%, #f97316 ${pct}%, rgba(255,255,255,.1) ${pct}% 100%)` }} title="Profile strength">
      <div className="grid h-12 w-12 place-items-center rounded-full bg-slate-900 text-center leading-none">
        <span className="text-sm font-extrabold">{pct}%<span className="block text-[9px] font-medium text-slate-400">profile</span></span>
      </div>
    </div>
  );
}

/** A raised, pressable shortcut tile. */
function Tile({ href, onClick, icon, n, label, tone }: { href?: string; onClick?: () => void; icon: string; n?: number; label: string; tone: string }) {
  const body = (
    <>
      <span className={cx("relative grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-b text-xl shadow-[0_6px_14px_-4px_rgba(15,23,42,.45),inset_0_2px_0_rgba(255,255,255,.45)]", tone)}>
        {icon}
        {n !== undefined && n > 0 && <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-slate-900 px-1 text-[10px] font-bold text-white ring-2 ring-white">{n}</span>}
      </span>
      <span className="mt-2 text-center text-[11px] font-semibold leading-tight text-slate-700 sm:text-xs">{label}</span>
    </>
  );
  const cls = "tile3d rise flex min-h-24 flex-col items-center justify-center rounded-2xl bg-white p-2 ring-1 ring-slate-200";
  return href ? <Link href={href} className={cls}>{body}</Link> : <button onClick={onClick} className={cls}>{body}</button>;
}

/** Card that opens and closes; the note shows the key fact while closed. */
function Fold({ title, note, open, id, children }: { title: string; note?: string; open?: boolean; id?: string; children: React.ReactNode }) {
  return (
    <details id={id} open={open} className="fold rise group scroll-mt-24 rounded-3xl bg-white shadow-[0_8px_24px_-16px_rgba(15,23,42,.35)] ring-1 ring-slate-200">
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-5 py-3 [&::-webkit-details-marker]:hidden">
        <h2 className="flex-1 text-base font-bold sm:text-lg">{title}</h2>
        {note && <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">{note}</span>}
        <span className="shrink-0 text-slate-400 transition-transform group-open:rotate-180">▾</span>
      </summary>
      <div className="px-5 pb-5">{children}</div>
    </details>
  );
}

function ResumeCard({ c }: { c: Candidate }) {
  const docs = Object.values(c.resume?.docs ?? {});
  const verified = docs.filter((d) => d.verified).length;
  return (
    <div>
      <p className="text-xs text-slate-500">Auto-built from your details. Documents stay ready for your next job.</p>
      <div className="mt-4 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl bg-slate-50 p-2"><p className="text-lg font-extrabold">{c.resume?.jobs.length ?? 0}</p><p className="text-[11px] text-slate-500">jobs</p></div>
        <div className="rounded-xl bg-slate-50 p-2"><p className="text-lg font-extrabold">{docs.length}</p><p className="text-[11px] text-slate-500">documents</p></div>
        <div className="rounded-xl bg-emerald-50 p-2"><p className="text-lg font-extrabold text-emerald-700">{verified}</p><p className="text-[11px] text-slate-500">verified</p></div>
      </div>
      <Link href="/candidate/resume" className="mt-4 block rounded-full bg-slate-900 px-4 py-2 text-center text-sm font-semibold text-white hover:bg-slate-700">{c.resume ? "Edit resume & documents" : "Build my resume"}</Link>
      {c.resume && <Link href={sharePath(c)} className="mt-2 block text-center text-sm font-semibold text-orange-600">View my shareable link →</Link>}
    </div>
  );
}

function Stat({ n, l }: { n: string; l: string }) {
  return (
    <div className="rounded-2xl bg-white/[.06] p-3 shadow-[inset_0_1px_0_rgba(255,255,255,.08)] ring-1 ring-white/10 sm:p-4">
      <p className="text-lg font-extrabold sm:text-xl">{n}</p>
      <p className="text-[11px] leading-tight text-slate-400 sm:text-xs">{l}</p>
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
