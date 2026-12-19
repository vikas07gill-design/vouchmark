"use client";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { COURSES, DAILY_INTERVIEW_CAP, SALARY_SLABS, slabById } from "@/lib/config";
import { isFinanceRole } from "@/lib/roles";
import { BADGE_TIERS, SCORE_LABELS, scoreLabels, type BadgeTier, type Candidate, type CourseId, type ScoreKey, type Scores } from "@/lib/types";
import { fmtDate, inr, todayISO } from "@/lib/format";
import { Button, Card, PageHeader, SkillTag, StatusPill, TierBadge, cx } from "@/components/ui";
import { ResumeView } from "@/components/ResumeView";
import { NOTE_LIMITS } from "@/lib/engine";
import { maskContacts } from "@/lib/hiring";
import { identifyingWords } from "@/lib/privacy";

const KEYS = Object.keys(SCORE_LABELS) as ScoreKey[];
const SCORE_TO_COURSE: Partial<Record<ScoreKey, CourseId>> = { gst: "gst", tds: "tds", tally: "tally", busy: "busy", bookClosing: "closing", technical: "recon" };

function suggestTier(s: Scores): BadgeTier {
  const core = (s.technical + s.gst + s.tds + s.communication + s.ownership) / 5;
  if (core >= 4.4 && s.bookClosing >= 4 && s.ownership >= 4) return "Top";
  if (core >= 3.4) return "Mid";
  return "Starting";
}
/** The last evaluator name on this device. Optional: a browser that blocks storage just won't remember it. */
const remembered = {
  get: () => { try { return localStorage.getItem("cc-evaluator") ?? ""; } catch { return ""; } },
  set: (v: string) => { try { localStorage.setItem("cc-evaluator", v); } catch { /* not remembered */ } },
};
const tierSlab: Record<BadgeTier, string> = { Starting: "s20", Mid: "s30", Top: "s40" };

export default function Evaluate() {
  const { ready, db, slotsUsed } = useStore();
  const [sel, setSel] = useState<string | null>(null);
  const queue = useMemo(() => {
    const rank = (c: Candidate) => (c.status === "Pending Review" ? 0 : c.status === "Untested" ? 1 : 2);
    return [...db.candidates].sort((a, b) => rank(a) - rank(b) || b.verificationRequests - a.verificationRequests);
  }, [db.candidates]);
  if (!ready) return null;
  const current = db.candidates.find((c) => c.id === sel);
  const today = todayISO();

  return (
    <div>
      <PageHeader eyebrow="Internal · Evaluator console" title="Live observation scorecard"
        sub="Score the candidate during the interview, assign a badge tier, set the market salary standard, prescribe modules and publish." />
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <aside className="space-y-3">
          <Card className="bg-slate-900 text-white">
            <p className="text-xs uppercase text-slate-400">Today&apos;s interview capacity</p>
            <p className="text-2xl font-bold">{slotsUsed(today)} / {DAILY_INTERVIEW_CAP}</p>
          </Card>
          {queue.map((c) => (
            <button key={c.id} onClick={() => setSel(c.id)}
              className={cx("w-full rounded-xl border p-3 text-left text-sm", sel === c.id ? "border-slate-900 bg-white ring-2 ring-slate-900" : "border-slate-200 bg-white hover:border-slate-400")}>
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold">{c.contact.fullName}</span>
                <StatusPill status={c.status} />
              </div>
              <p className="text-slate-500">{c.role} · {c.experienceYears} yrs · {c.city}</p>
              <p className="mt-1 text-xs text-slate-500">
                {c.slot && `🗓 ${fmtDate(c.slot.date)} ${c.slot.time} · `}
                {c.verificationRequests > 0 && `🔥 ${c.verificationRequests} employer request(s) · `}
                {c.retestRequested && "↻ Re-test requested"}
                {c.evaluation && !c.retestRequested && `Badge: ${c.evaluation.tier}`}
              </p>
            </button>
          ))}
        </aside>
        <section>{current ? <Scorecard key={current.id} c={current} onDone={() => setSel(null)} /> : <Card className="text-center text-slate-500">Pick a candidate from the queue to start scoring.</Card>}</section>
      </div>
      <JoiningsAndCoupons />
    </div>
  );
}

/** "I Joined" reports: confirm the joining fee came in and release the candidate's coupon. */
function JoiningsAndCoupons() {
  const { db, markPaid } = useStore();
  const rows = db.hirings.filter((h) => h.joinClaim).sort((a, b) => (b.joinClaim!.submittedAt).localeCompare(a.joinClaim!.submittedAt));
  if (!rows.length) return null;
  return (
    <Card className="mt-8 overflow-x-auto">
      <h2 className="text-lg font-bold">Joinings &amp; coupons</h2>
      <p className="text-sm text-slate-500">Candidate presses I Joined → company confirms → you mark the joining fee received, which issues the coupon.</p>
      <table className="mt-3 w-full text-left text-sm">
        <thead><tr className="text-xs uppercase text-slate-500">{["Candidate", "Company", "Joined", "Status", "Joining fee", "Coupon", ""].map((x) => <th key={x} className="py-2 pr-3">{x}</th>)}</tr></thead>
        <tbody>
          {rows.map((h) => {
            const j = h.joinClaim!;
            const c = db.candidates.find((x) => x.id === h.candidateId);
            const fee = db.payments.find((p) => p.id === j.feePaymentId);
            return (
              <tr key={h.id} className="border-t border-slate-100">
                <td className="py-2 pr-3 font-semibold">{c?.contact.fullName}</td>
                <td className="py-2 pr-3">{h.company}</td>
                <td className="py-2 pr-3">{fmtDate(j.joiningDate)}</td>
                <td className="py-2 pr-3">{j.status}</td>
                <td className="py-2 pr-3">{fee ? `${inr(fee.amount)} · ${fee.paidAt ? "received" : "pending"}` : "—"}</td>
                <td className="py-2 pr-3">{j.couponCode ? `${j.coupon} · ${j.couponCode}` : j.coupon ?? "—"}</td>
                <td className="py-2">{fee && !fee.paidAt && <Button variant="gold" onClick={() => markPaid(fee.id)}>Fee received · issue coupon</Button>}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </Card>
  );
}

function Scorecard({ c, onDone }: { c: Candidate; onDone: () => void }) {
  const { db, publishEvaluation, updateCandidate } = useStore();
  const init: Scores = c.evaluation?.scores ?? { technical: 3, gst: 3, tds: 3, tally: 3, busy: 3, bookClosing: 3, communication: 3, ownership: 3 };
  const [scores, setScores] = useState<Scores>(init);
  const [tier, setTier] = useState<BadgeTier>(c.evaluation?.tier ?? suggestTier(init));
  const [slabId, setSlabId] = useState(c.evaluation?.slabId ?? tierSlab[suggestTier(init)]);
  const [courses, setCourses] = useState<CourseId[]>(c.gaps.filter((g) => g.mode !== "completed").map((g) => g.courseId));
  const [notes, setNotes] = useState(c.evaluation?.notes ?? "");
  // Names used on earlier interviews, so the same person is always spelt the same way.
  const pastEvaluators = useMemo(() => [...new Set(db.candidates.map((x) => x.evaluation?.evaluator?.trim()).filter((x): x is string => !!x))].sort(), [db.candidates]);
  const [evaluator, setEvaluator] = useState(() => c.evaluation?.evaluator ?? remembered.get());
  // What companies won't see before unlock: mobile, email, the person's name and past employers.
  const hiddenBits = useMemo(() => {
    const t = notes.toLowerCase();
    const { names, employers } = identifyingWords(c);
    const found = [...employers, ...names].filter((w) => t.includes(w.toLowerCase()));
    if (maskContacts(notes) !== notes) found.unshift("a mobile number or email");
    return found;
  }, [notes, c]);
  const [done, setDone] = useState(false);
  const suggested = suggestTier(scores);

  const setScore = (k: ScoreKey, v: number) => {
    const next = { ...scores, [k]: v };
    setScores(next);
    const course = isFinanceRole(c.role) ? SCORE_TO_COURSE[k] : undefined;
    if (course) setCourses((cs) => (v <= 2 ? (cs.includes(course) ? cs : [...cs, course]) : cs.filter((x) => x !== course)));
  };

  if (done) {
    return (
      <Card className="space-y-3 text-center">
        <p className="text-4xl">✓</p>
        <h2 className="text-xl font-semibold">Published as a Tested profile</h2>
        <p className="text-slate-600">{c.contact.fullName} now shows the <b>{tier}</b> badge and <b>{slabById(slabId)?.label}</b> in the talent directory.</p>
        <Button onClick={onDone}>Back to queue</Button>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold">{c.contact.fullName}</h2>
            <p className="text-sm text-slate-500">{c.role} · {c.experienceYears} yrs · {c.city} · {c.contact.currentEmployer || "—"}</p>
            <p className="text-sm text-slate-500">{c.contact.phone} · {c.contact.email}</p>
          </div>
          <div className="text-right text-sm">
            <p className="text-slate-500">Expected</p>
            <p className="font-semibold">{inr(c.expectedSalary)}/mo</p>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">{c.skills.map((s) => <SkillTag key={s}>{s}</SkillTag>)}</div>
      </Card>

      <details className="rounded-3xl bg-white ring-1 ring-slate-200">
        <summary className="cursor-pointer p-5 font-semibold">Resume &amp; document verification ({Object.values(c.resume?.docs ?? {}).filter((d) => d.verified).length}/{Object.keys(c.resume?.docs ?? {}).length} verified)</summary>
        <div className="p-3 pt-0">
          {c.resume ? (
            <ResumeView c={c} mode="evaluator" onVerify={(docId, v) => updateCandidate(c.id, { resume: { ...c.resume!, docs: { ...c.resume!.docs, [docId]: { ...c.resume!.docs[docId], verified: v } } } })} />
          ) : <p className="p-4 text-sm text-slate-500">This candidate hasn&apos;t built a resume yet.</p>}
        </div>
      </details>

      <Card>
        <h3 className="font-semibold">Scores (1 = basic exposure, 5 = independent ownership)</h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {KEYS.map((k) => (
            <div key={k}>
              <div className="flex justify-between text-sm"><span>{scoreLabels(isFinanceRole(c.role))[k]}</span><b>{scores[k]}</b></div>
              <div className="mt-1 flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} onClick={() => setScore(k, n)}
                    className={cx("h-8 flex-1 rounded-md text-sm font-semibold", n <= scores[k] ? (scores[k] >= 4 ? "bg-emerald-500 text-white" : scores[k] >= 3 ? "bg-amber-400" : "bg-rose-400 text-white") : "bg-slate-100 text-slate-400")}>
                    {n}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="space-y-3">
          <h3 className="font-semibold">Badge tier</h3>
          <p className="text-xs text-slate-500">Suggested from scores: <b>{suggested}</b></p>
          <div className="flex flex-wrap gap-2">
            {BADGE_TIERS.map((t) => (
              <button key={t} onClick={() => { setTier(t); setSlabId(tierSlab[t]); }} className={cx("rounded-full p-0.5", tier === t && "ring-2 ring-slate-900")}>
                <TierBadge tier={t} />
              </button>
            ))}
          </div>
          <h3 className="pt-2 font-semibold">Market standard salary (shown for reference)</h3>
          <select className="w-full" value={slabId} onChange={(e) => setSlabId(e.target.value)}>
            {SALARY_SLABS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        </Card>
        <Card className="space-y-2">
          <h3 className="font-semibold">Prescribe modules</h3>
          <p className="text-xs text-slate-500">{isFinanceRole(c.role) ? "Auto-ticked when a related score is 2 or below." : `${c.role}: tick only the modules that fit this job.`}</p>
          {COURSES.map((co) => (
            <label key={co.id} className="flex items-center gap-2 font-normal">
              <input type="checkbox" checked={courses.includes(co.id)} onChange={() => setCourses(courses.includes(co.id) ? courses.filter((x) => x !== co.id) : [...courses, co.id])} />
              {co.title} <span className="text-xs text-slate-400">({co.hours}h)</span>
            </label>
          ))}
        </Card>
      </div>

      <Card className="space-y-3">
        <h3 className="font-semibold">Observation notes</h3>
        <p className="text-xs text-slate-500">Shown to the candidate, and to every company on the browsing plan even before they unlock. Before unlock, companies see them without the candidate&apos;s name, past employers, mobile or email.</p>
        <textarea rows={4} className="w-full" maxLength={NOTE_LIMITS.notes} placeholder="What did they do on their own? Where did they need prompting?" value={notes} onChange={(e) => setNotes(e.target.value)} />
        <div className="flex flex-wrap justify-between gap-2 text-xs text-slate-500">
          <span>{notes.trim().length < NOTE_LIMITS.minNotes ? "Write at least a couple of sentences of notes to publish." : ""}</span>
          <span>{notes.length} / {NOTE_LIMITS.notes}</span>
        </div>
        {hiddenBits.length > 0 && (
          <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900 ring-1 ring-amber-200">
            Hidden from companies until they unlock: <b>{hiddenBits.join(", ")}</b>. Better to describe the work (&quot;a CA firm with 12 clients&quot;) than name the firm or the person.
          </p>
        )}
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <label className="block">Evaluator (who took the interview)</label>
            <input list="cc-evaluators" maxLength={NOTE_LIMITS.evaluator} placeholder="Pick or type a name" value={evaluator} onChange={(e) => setEvaluator(e.target.value)} />
            <datalist id="cc-evaluators">{pastEvaluators.map((n) => <option key={n} value={n} />)}</datalist>
          </div>
          <Button disabled={notes.trim().length < NOTE_LIMITS.minNotes || !evaluator.trim()} onClick={() => {
            const who = evaluator.trim();
            remembered.set(who);
            publishEvaluation(c.id, { date: todayISO(), evaluator: who, scores, tier, slabId, notes: notes.trim() }, courses);
            setDone(true);
          }}>Publish as Tested profile</Button>
        </div>
      </Card>
    </div>
  );
}
