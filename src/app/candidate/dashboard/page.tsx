"use client";
import Link from "next/link";
import { useStore } from "@/lib/store";
import { courseById, slabById } from "@/lib/config";
import { SCORE_LABELS, type ScoreKey } from "@/lib/types";
import { fmtDate, inr } from "@/lib/format";
import { Button, Card, PageHeader, ScoreBar, SkillTag, StatusPill, TierBadge, cx } from "@/components/ui";
import { SlotPicker } from "@/components/SlotPicker";

export default function Dashboard() {
  const { ready, me, db, signInAs, signOutCandidate, setGapMode, requestRetest, updateCandidate } = useStore();
  if (!ready) return null;

  if (!me) {
    return (
      <div className="mx-auto max-w-2xl">
        <PageHeader eyebrow="Candidate dashboard" title="No profile on this device yet" sub="Create your free profile, or open a sample profile to explore the dashboard." />
        <Card className="space-y-4">
          <Link href="/candidate/onboarding" className="inline-flex rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white">Create my profile</Link>
          <div>
            <p className="mb-2 text-sm font-semibold text-slate-700">Demo: view as a sample candidate</p>
            <div className="flex flex-wrap gap-2">
              {["vm102", "vm103", "vm108", "vm111"].map((id) => {
                const c = db.candidates.find((x) => x.id === id);
                if (!c) return null;
                return <Button key={id} variant="secondary" onClick={() => signInAs(id)}>{c.contact.fullName} · {c.status}</Button>;
              })}
            </div>
          </div>
        </Card>
      </div>
    );
  }

  const ev = me.evaluation;
  const slab = slabById(ev?.slabId);
  const gapsOpen = me.gaps.filter((g) => g.mode !== "completed");
  const allGapsDone = me.gaps.length > 0 && gapsOpen.length === 0;

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageHeader eyebrow="Candidate dashboard" title={`Hi, ${me.contact.fullName.split(" ")[0]}`} sub={`${me.role} · ${me.experienceYears} yrs · ${me.city} · Profile ID ${me.id.toUpperCase()}`} />
        <Button variant="ghost" onClick={signOutCandidate}>Switch profile</Button>
      </div>

      {/* Status track */}
      <Card className="mb-6">
        <div className="grid gap-2 sm:grid-cols-3">
          {(["Untested", "Pending Review", "Tested"] as const).map((s, i) => {
            const idx = ["Untested", "Pending Review", "Tested"].indexOf(me.status);
            return (
              <div key={s} className={cx("rounded-lg px-3 py-2 text-sm font-medium", i < idx ? "bg-emerald-100 text-emerald-800" : i === idx ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-400")}>
                {i + 1}. {s === "Tested" ? "Tested & Badged" : s}
              </div>
            );
          })}
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {me.status === "Tested" && ev && slab ? (
            <>
              <Card className="grid gap-5 border-emerald-200 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-500">Your badge</p>
                  <div className="mt-2"><TierBadge tier={ev.tier} size="lg" /></div>
                  <p className="mt-2 text-xs text-slate-500">Evaluated {fmtDate(ev.date)} by {ev.evaluator}</p>
                </div>
                <div className="rounded-xl bg-emerald-50 p-4">
                  <p className="text-xs font-semibold uppercase text-emerald-700">🔒 Locked salary slab</p>
                  <p className="mt-1 text-xl font-bold text-emerald-900">{slab.label}</p>
                  <p className="mt-1 text-xs text-emerald-800">Shown to employers. It changes only after a re-evaluation.</p>
                </div>
              </Card>
              <Card>
                <h2 className="font-semibold">Interview observation notes</h2>
                <p className="mt-2 text-sm text-slate-700">{ev.notes}</p>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {(Object.keys(SCORE_LABELS) as ScoreKey[]).map((k) => <ScoreBar key={k} label={SCORE_LABELS[k]} value={ev.scores[k]} />)}
                </div>
              </Card>
            </>
          ) : me.status === "Pending Review" && me.slot ? (
            <Card className="border-orange-200">
              <h2 className="font-semibold">Your interview is booked</h2>
              <p className="mt-2 text-2xl font-bold">{fmtDate(me.slot.date)} · {me.slot.time}</p>
              <p className="mt-2 text-sm text-slate-600">Keep Tally/Busy open and have a sample GST return ready to walk through. You&apos;ll get your badge and salary slab within 24 hours.</p>
              <Button variant="secondary" className="mt-4" onClick={() => updateCandidate(me.id, { slot: undefined, status: "Untested" })}>Cancel slot</Button>
            </Card>
          ) : (
            <Card>
              <h2 className="font-semibold">Book your live observation interview</h2>
              <p className="mb-4 mt-1 text-sm text-slate-600">You&apos;re listed as <b>Untested</b>. Get tested to earn a badge, a verified salary slab and access to employers.</p>
              <SlotPicker candidateId={me.id} />
            </Card>
          )}

          {me.gaps.length > 0 && (
            <Card>
              <h2 className="font-semibold">Skill gaps &amp; recommended modules</h2>
              <p className="mt-1 text-sm text-slate-600">Close these to upgrade your badge. Study on your own or take the short course, then request a re-test.</p>
              <div className="mt-4 space-y-3">
                {me.gaps.map((g) => {
                  const c = courseById(g.courseId);
                  return (
                    <div key={g.courseId} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4">
                      <div>
                        <p className="font-semibold">{c.title} <span className="text-xs font-normal text-slate-500">· {c.hours} hrs</span></p>
                        <p className="text-sm text-slate-500">{c.covers}</p>
                      </div>
                      {g.mode === "completed" ? (
                        <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">✓ Completed</span>
                      ) : (
                        <div className="flex gap-2">
                          {g.mode === "not-started" && <>
                            <Button variant="secondary" onClick={() => setGapMode(me.id, g.courseId, "self-study")}>Self-study</Button>
                            <Button variant="gold" onClick={() => setGapMode(me.id, g.courseId, "enrolled")}>Enrol in course</Button>
                          </>}
                          {g.mode !== "not-started" && <>
                            <span className="self-center text-xs text-slate-500">{g.mode === "enrolled" ? "Enrolled" : "Self-studying"}</span>
                            <Button onClick={() => setGapMode(me.id, g.courseId, "completed")}>Mark complete</Button>
                          </>}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="mt-4 flex items-center justify-between rounded-xl bg-slate-50 p-4">
                <p className="text-sm text-slate-600">{me.retestRequested ? "Re-test requested. Pick a slot below." : allGapsDone ? "All modules done. You're ready for a re-test." : `${gapsOpen.length} module(s) left before re-test.`}</p>
                <Button disabled={!allGapsDone || me.retestRequested} onClick={() => requestRetest(me.id)}>Request re-evaluation</Button>
              </div>
              {me.retestRequested && <div className="mt-4"><SlotPicker candidateId={me.id} /></div>}
            </Card>
          )}
        </div>

        <aside className="space-y-6">
          <Card>
            <div className="flex items-center justify-between"><h2 className="font-semibold">Public preview</h2><StatusPill status={me.status} /></div>
            <p className="mt-1 text-xs text-slate-500">This is what employers see. Your name, phone, email, resume and employer are hidden.</p>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-slate-500">Role</dt><dd>{me.role}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Experience</dt><dd>{me.experienceYears} yrs</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">City</dt><dd>{me.city}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Expected</dt><dd>{inr(me.expectedSalary)}/mo</dd></div>
            </dl>
            <div className="mt-3 flex flex-wrap gap-1.5">{me.skills.map((s) => <SkillTag key={s}>{s}</SkillTag>)}</div>
          </Card>
          <Card>
            <h2 className="font-semibold">Private details</h2>
            <dl className="mt-3 space-y-1 text-sm text-slate-700">
              <dd>{me.contact.fullName}</dd><dd>{me.contact.phone}</dd><dd>{me.contact.email}</dd>
              {me.contact.currentEmployer && <dd>{me.contact.currentEmployer}</dd>}
              {me.contact.resumeFile && <dd>📄 {me.contact.resumeFile}</dd>}
            </dl>
          </Card>
          {me.verificationRequests > 0 && (
            <Card className="border-amber-300 bg-amber-50">
              <p className="text-sm font-semibold text-amber-900">🔥 {me.verificationRequests} employer{me.verificationRequests > 1 ? "s" : ""} asked us to verify you</p>
              <p className="mt-1 text-xs text-amber-800">Book your interview to get in front of them.</p>
            </Card>
          )}
        </aside>
      </div>
    </div>
  );
}
