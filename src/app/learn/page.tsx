"use client";
import { useStore } from "@/lib/store";
import { COURSES, courseById } from "@/lib/config";
import type { Course, Seminar } from "@/lib/types";
import { fmtDate, inr, todayISO } from "@/lib/format";
import { to12 } from "@/lib/hiring";
import { Button, Card, PageHeader, cx } from "@/components/ui";
import { MyPayRequests } from "@/components/MyPayRequests";

export default function Learn() {
  const { ready, me, db, enroll, lessonDone, toggleSeminar } = useStore();
  if (!ready || !me) return null;

  const mine = db.enrollments.filter((e) => e.candidateId === me.id);
  const enrolled = (id: string) => mine.find((e) => e.courseId === id);
  const gapIds = me.gaps.filter((g) => g.mode !== "completed").map((g) => g.courseId);
  const upcoming = db.seminars.filter((s) => s.date >= todayISO());
  const myRegs = upcoming.filter((s) => s.registered.includes(me.id));

  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Learn & grow" title="Training and live classes"
        sub="Short practical courses and live seminars by working CAs. Close your skill gaps, earn a certificate on your resume, then re-test for a higher badge." />

      <MyPayRequests />

      {/* My learning */}
      {(mine.length > 0 || myRegs.length > 0) && (
        <section className="grid gap-6 lg:grid-cols-2">
          <Card>
            <h2 className="text-lg font-bold">My courses</h2>
            {mine.length === 0 && <p className="mt-2 text-sm text-slate-500">No courses yet.</p>}
            <ul className="mt-3 space-y-4">
              {mine.map((e) => {
                const c = courseById(e.courseId);
                const pct = Math.round((e.done / c.lessons.length) * 100);
                return (
                  <li key={e.courseId} className="rounded-2xl border border-slate-200 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold">{c.title}</p>
                      <span className="text-sm font-bold">{pct}%</span>
                    </div>
                    <div className="mt-2 h-2 rounded-full bg-slate-100"><div className={cx("h-2 rounded-full", e.completedAt ? "bg-emerald-500" : "bg-amber-400")} style={{ width: `${pct}%` }} /></div>
                    {e.completedAt ? (
                      <p className="mt-3 text-sm font-semibold text-emerald-700">🎓 Completed {fmtDate(e.completedAt)} · certificate added to your resume</p>
                    ) : (
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm text-slate-600">Next: <b>{c.lessons[e.done]}</b></p>
                        <Button onClick={() => lessonDone(e.courseId)}>Mark lesson done</Button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </Card>
          <Card>
            <h2 className="text-lg font-bold">My live sessions</h2>
            {myRegs.length === 0 && <p className="mt-2 text-sm text-slate-500">You haven&apos;t registered for a live session yet.</p>}
            <ul className="mt-3 space-y-3">
              {myRegs.map((s) => (
                <li key={s.id} className="flex items-center gap-4 rounded-2xl bg-slate-50 p-4">
                  <DateBox d={s.date} />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{s.title}</p>
                    <p className="text-sm text-slate-500">{to12(s.time)} · {s.mins} min · {s.trainer}</p>
                    <p className="mt-1 text-xs text-emerald-700">✓ Registered. Join link is sent by email and WhatsApp 15 minutes before.</p>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </section>
      )}

      {/* Recommended */}
      {gapIds.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-bold">Recommended for you <span className="text-sm font-normal text-slate-500">· from your test results</span></h2>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {gapIds.map((id) => <CourseCard key={id} c={courseById(id)} enrolled={!!enrolled(id)} onEnroll={() => enroll(id)} highlight />)}
          </div>
        </section>
      )}

      {/* Live seminars */}
      <section>
        <h2 className="mb-3 text-lg font-bold">Upcoming live seminars</h2>
        <div className="grid gap-5 md:grid-cols-2">
          {upcoming.map((s) => <SeminarCard key={s.id} s={s} isIn={s.registered.includes(me.id)} onToggle={() => toggleSeminar(s.id)} />)}
        </div>
        {upcoming.length === 0 && <Card className="text-center text-sm text-slate-500">New sessions are announced every week.</Card>}
      </section>

      {/* Catalog */}
      <section>
        <h2 className="mb-3 text-lg font-bold">All courses</h2>
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {COURSES.map((c) => <CourseCard key={c.id} c={c} enrolled={!!enrolled(c.id)} onEnroll={() => enroll(c.id)} />)}
        </div>
        <p className="mt-3 text-xs text-slate-500">Prices shown are demo values. Payment through Razorpay is added before launch.</p>
      </section>
    </div>
  );
}

function CourseCard({ c, enrolled, onEnroll, highlight }: { c: Course; enrolled: boolean; onEnroll: () => void; highlight?: boolean }) {
  return (
    <Card className={cx("flex flex-col gap-3", highlight && "ring-2 ring-amber-300")}>
      <div className="flex items-center justify-between">
        <span className={cx("rounded-full px-2.5 py-0.5 text-xs font-semibold", c.format === "Live batch" ? "bg-rose-50 text-rose-700" : "bg-sky-50 text-sky-700")}>{c.format === "Live batch" ? "● Live batch" : "Self-paced"}</span>
        <span className="text-sm font-bold">{c.price ? inr(c.price) : "Free"}</span>
      </div>
      <h3 className="text-lg font-bold leading-snug">{c.title}</h3>
      <p className="text-sm text-slate-600">{c.covers}</p>
      <p className="text-xs text-slate-500">{c.lessons.length} lessons · {c.hours} hours · {c.trainer}</p>
      <div className="mt-auto pt-2">
        {enrolled ? <p className="rounded-full bg-emerald-50 px-4 py-2 text-center text-sm font-semibold text-emerald-700">✓ Enrolled</p>
          : <Button className="w-full" variant={highlight ? "gold" : "primary"} onClick={onEnroll}>{c.price ? `Enrol · ${inr(c.price)}` : "Start free"}</Button>}
      </div>
    </Card>
  );
}

function SeminarCard({ s, isIn, onToggle }: { s: Seminar; isIn: boolean; onToggle: () => void }) {
  const left = s.seats - s.registered.length;
  return (
    <Card className="flex gap-4">
      <DateBox d={s.date} />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">● Live</span>
          <span className="text-xs font-semibold text-slate-500">{s.price ? inr(s.price) : "Free"}</span>
        </div>
        <h3 className="font-bold leading-snug">{s.title}</h3>
        <p className="text-sm text-slate-600">{s.about}</p>
        <p className="text-xs text-slate-500">{to12(s.time)} · {s.mins} min · {s.trainer} · {left > 0 ? `${left} seats left` : "Full"}</p>
        <div className="pt-1">
          {isIn ? (
            <Button variant="secondary" onClick={onToggle}>✓ Registered · Cancel</Button>
          ) : (
            <Button variant="gold" disabled={left <= 0} onClick={onToggle}>{s.price ? `Register · ${inr(s.price)}` : "Register free"}</Button>
          )}
        </div>
      </div>
    </Card>
  );
}

function DateBox({ d }: { d: string }) {
  const dt = new Date(d);
  return (
    <div className="flex h-16 w-14 shrink-0 flex-col items-center justify-center rounded-2xl bg-slate-900 text-white">
      <span className="text-[10px] font-semibold uppercase text-amber-300">{dt.toLocaleDateString("en-IN", { month: "short" })}</span>
      <span className="text-xl font-extrabold leading-none">{dt.getDate()}</span>
    </div>
  );
}
