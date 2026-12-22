"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { COURSES, courseById } from "@/lib/config";
import type { Course, CourseId, Enrollment, Seminar } from "@/lib/types";
import { doneLessonsOf } from "@/lib/engine";
import { fmtDate, inr } from "@/lib/format";
import { to12 } from "@/lib/hiring";
import { Button, Card, PageHeader, cx } from "@/components/ui";
import { MyPayRequests } from "@/components/MyPayRequests";
import { YouTubeLesson } from "@/components/YouTubeLesson";

type Tab = "mine" | "all" | "live";
const JOIN_BEFORE_MIN = 15;

/** Start and end of a live session, in the viewer's clock. */
const span = (s: Seminar) => {
  const start = new Date(`${s.date}T${s.time}:00`).getTime();
  return { start, end: start + s.mins * 60000 };
};

export default function Learn() {
  const { ready, me, role, db, enroll, lessonDone, toggleSeminar, joinSeminar } = useStore();
  const [tab, setTab] = useState<Tab | undefined>();
  const [open, setOpen] = useState<{ id: CourseId; lesson?: number } | undefined>();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(t); }, []);
  if (!ready) return null;

  const seeker = role === "candidate" && !!me;
  const mine = seeker ? db.enrollments.filter((e) => e.candidateId === me!.id) : [];
  const enrolled = (id: string) => mine.find((e) => e.courseId === id);
  // A course with no videos and no live class yet is not shown or sold; people already in it still see it.
  const shown = COURSES.filter((c) => role === "owner" || db.coursesReady.includes(c.id) || !!enrolled(c.id));
  const gapIds = seeker ? me!.gaps.filter((g) => g.mode !== "completed" && db.coursesReady.includes(g.courseId)).map((g) => g.courseId) : [];
  const sessions = db.seminars.filter((s) => span(s).end + 7 * 86400000 > now || s.recording).sort((p, q) => span(p).start - span(q).start);
  const current: Tab = tab ?? (mine.length ? "mine" : "all");
  const videosOf = (id: CourseId) => db.courseMedia?.[id] ?? [];
  const canWatch = (c: Course) => c.price === 0 || !!enrolled(c.id) || role === "owner";
  const openCourse = (c: Course) => { setOpen({ id: c.id }); setTimeout(() => document.getElementById("player")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50); };

  const join = async (s: Seminar) => {
    const w = window.open("", "_blank");
    const r = await joinSeminar(s.id);
    if (r.link) { if (w) w.location.href = r.link; else window.location.href = r.link; }
    else w?.close();
  };

  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Learn & grow" title="Courses and live classes"
        sub="Practical accounts courses and live sessions. Watch the lesson videos, join the live classes, and the course certificate goes on your resume." />

      {seeker && <MyPayRequests />}
      {!seeker && (
        <Card className="flex flex-wrap items-center justify-between gap-3 bg-amber-50 ring-1 ring-amber-200">
          <p className="text-sm text-amber-900">{role ? "You can watch the free courses. Progress and certificates are for job seeker logins." : "Free courses are open to everyone. Log in as a job seeker to save your progress and get the certificate on your resume."}</p>
          {!role && <Link href="/login?next=/learn" className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white">Log in</Link>}
        </Card>
      )}

      <div className="flex flex-wrap gap-2">
        {([seeker && ["mine", `My Courses${mine.length ? ` (${mine.length})` : ""}`], ["all", "All courses"], ["live", "Live sessions"]].filter(Boolean) as [Tab, string][]).map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={cx("rounded-full px-4 py-2 text-sm font-semibold", current === k ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200")}>{l}</button>
        ))}
      </div>

      {open && (
        <CoursePlayer key={open.id} c={courseById(open.id)} videos={canWatch(courseById(open.id)) ? videosOf(open.id) : []} en={enrolled(open.id)}
          sessions={db.seminars.filter((s) => s.courseId === open.id && typeof s.lesson === "number")}
          start={open.lesson} seeker={seeker} onClose={() => setOpen(undefined)}
          onWatched={(i) => { if (seeker && !enrolled(open.id)?.completedAt) lessonDone(open.id, i); }} />
      )}

      {current === "mine" && seeker && (
        <section className="space-y-6">
          {mine.length === 0 && <Card className="text-center text-sm text-slate-500">You haven&apos;t started a course yet. Pick one from <button className="font-semibold underline" onClick={() => setTab("all")}>All courses</button>.</Card>}
          <div className="grid gap-5 md:grid-cols-2">
            {mine.map((e) => <MyCourseCard key={e.courseId} e={e} c={courseById(e.courseId)} hasVideos={videosOf(e.courseId).some(Boolean)} onOpen={() => openCourse(courseById(e.courseId))} />)}
          </div>
          {gapIds.length > 0 && (
            <div>
              <h2 className="mb-3 text-lg font-bold">Recommended for you <span className="text-sm font-normal text-slate-500">· from your test results</span></h2>
              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {gapIds.filter((id) => !enrolled(id)).map((id) => <CourseCard key={id} c={courseById(id)} lessonsWithVideo={videosOf(id).filter(Boolean).length} seeker={seeker} enrolled={false} onEnroll={() => enroll(id)} onOpen={() => openCourse(courseById(id))} highlight />)}
              </div>
            </div>
          )}
        </section>
      )}

      {current === "all" && (
        <section>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {shown.map((c) => <CourseCard key={c.id} c={c} lessonsWithVideo={videosOf(c.id).filter(Boolean).length} seeker={seeker} enrolled={!!enrolled(c.id)} onEnroll={() => enroll(c.id)} onOpen={() => openCourse(c)} />)}
          </div>
          {shown.length === 0 && <Card className="text-center text-sm text-slate-500">No courses are open yet.</Card>}
        </section>
      )}

      {current === "live" && (
        <section className="space-y-3">
          <div className="grid gap-5 md:grid-cols-2">
            {sessions.map((s) => (
              <SeminarCard key={s.id} s={s} now={now} seeker={seeker} loggedIn={!!role} meId={me?.id} onToggle={() => toggleSeminar(s.id)} onJoin={() => join(s)}
                onRecordingWatched={() => { if (seeker && s.courseId && typeof s.lesson === "number" && (courseById(s.courseId).price === 0 || enrolled(s.courseId))) lessonDone(s.courseId, s.lesson); }} />
            ))}
          </div>
          {sessions.length === 0 && <Card className="text-center text-sm text-slate-500">No live sessions are scheduled right now.</Card>}
        </section>
      )}
    </div>
  );
}

function MyCourseCard({ e, c, hasVideos, onOpen }: { e: Enrollment; c: Course; hasVideos: boolean; onOpen: () => void }) {
  const done = doneLessonsOf(e);
  const pct = Math.round((done.length / c.lessons.length) * 100);
  const next = c.lessons.findIndex((_, i) => !done.includes(i));
  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-bold">{c.title}</h3>
        <span className={cx("rounded-full px-2.5 py-0.5 text-xs font-semibold", c.price ? "bg-slate-100 text-slate-700" : "bg-emerald-50 text-emerald-700")}>{c.price ? inr(c.price) : "Free"}</span>
      </div>
      <div className="flex items-center justify-between text-sm text-slate-600"><span>{done.length} of {c.lessons.length} lessons done</span><b>{pct}%</b></div>
      <div className="h-2 rounded-full bg-slate-100"><div className={cx("h-2 rounded-full", e.completedAt ? "bg-emerald-500" : "bg-amber-400")} style={{ width: `${pct}%` }} /></div>
      {e.completedAt ? (
        <p className="text-sm font-semibold text-emerald-700">Completed {fmtDate(e.completedAt)} · certificate added to your resume</p>
      ) : (
        <p className="text-sm text-slate-600">Next: <b>{c.lessons[next]}</b></p>
      )}
      <Button className="mt-auto" variant={e.completedAt ? "secondary" : "gold"} onClick={onOpen}>{e.completedAt ? "Watch again" : hasVideos ? "▶ Continue" : "Open course"}</Button>
    </Card>
  );
}

function CoursePlayer({ c, videos, en, sessions, start, seeker, onClose, onWatched }: {
  c: Course; videos: string[]; en?: Enrollment; sessions: Seminar[]; start?: number; seeker: boolean; onClose: () => void; onWatched: (lesson: number) => void;
}) {
  const done = en ? doneLessonsOf(en) : [];
  const first = start ?? Math.max(0, c.lessons.findIndex((_, i) => !done.includes(i) && !!videos[i]));
  const [at, setAt] = useState(videos[first] ? first : Math.max(0, videos.findIndex(Boolean)));
  const live = (i: number) => sessions.find((s) => s.lesson === i);
  const pct = Math.round((done.length / c.lessons.length) * 100);
  return (
    <div id="player" className="scroll-mt-20"><Card className="space-y-4 ring-2 ring-amber-200">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold">{c.title}</h2>
          <p className="text-sm text-slate-500">{c.trainer} · {c.lessons.length} lessons{seeker ? ` · ${done.length} done (${pct}%)` : ""}</p>
        </div>
        <button onClick={onClose} className="rounded-full px-3 py-1 text-sm font-semibold ring-1 ring-slate-300">Close</button>
      </div>
      {seeker && <div className="h-2 rounded-full bg-slate-100"><div className={cx("h-2 rounded-full", en?.completedAt ? "bg-emerald-500" : "bg-amber-400")} style={{ width: `${pct}%` }} /></div>}
      {en?.completedAt && <p className="text-sm font-semibold text-emerald-700">Completed {fmtDate(en.completedAt)} · certificate added to your resume</p>}
      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <div>
          {videos[at] ? (
            <YouTubeLesson videoId={videos[at]} title={c.lessons[at]} onWatched={() => onWatched(at)} paid={c.price > 0} />
          ) : (
            <div className="grid aspect-video place-items-center rounded-2xl bg-slate-100 p-6 text-center text-sm text-slate-500">
              {live(at) ? <>This lesson is a live class on {fmtDate(live(at)!.date)} at {to12(live(at)!.time)}. Join it from Live sessions.</> : <>The video for this lesson is coming soon.</>}
            </div>
          )}
          <p className="mt-3 font-semibold">Lesson {at + 1}: {c.lessons[at]}</p>
        </div>
        <ul className="space-y-1.5">
          {c.lessons.map((l, i) => {
            const ok = done.includes(i);
            const ls = live(i);
            return (
              <li key={i}>
                <button onClick={() => setAt(i)} className={cx("flex w-full items-center gap-2 rounded-xl p-2.5 text-left text-sm", i === at ? "bg-amber-50 ring-1 ring-amber-300" : "bg-slate-50 hover:bg-slate-100")}>
                  <span className={cx("grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-bold", ok ? "bg-emerald-500 text-white" : i === at ? "bg-amber-400" : "ring-2 ring-slate-300")}>{ok ? "✓" : i + 1}</span>
                  <span className={cx("min-w-0 flex-1", i === at && "font-semibold")}>{l}</span>
                  {videos[i] ? <span className="text-[11px] font-bold text-rose-600">▶</span> : ls ? <span className="text-[11px] font-bold text-rose-700">● LIVE {fmtDate(ls.date)}</span> : <span className="text-[11px] text-slate-400">soon</span>}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      {!seeker && <p className="text-xs text-slate-500">Progress is saved only for job seeker logins.</p>}
    </Card></div>
  );
}

function CourseCard({ c, enrolled, seeker, lessonsWithVideo, onEnroll, onOpen, highlight }: { c: Course; enrolled: boolean; seeker: boolean; lessonsWithVideo: number; onEnroll: () => void; onOpen: () => void; highlight?: boolean }) {
  const pending = !!useStore().pendingPay("enroll", [c.id]);
  return (
    <Card className={cx("flex flex-col gap-3", highlight && "ring-2 ring-amber-300")}>
      <div className="flex items-center justify-between">
        <span className={cx("rounded-full px-2.5 py-0.5 text-xs font-semibold", c.format === "Live batch" ? "bg-rose-50 text-rose-700" : "bg-sky-50 text-sky-700")}>{c.format === "Live batch" ? "● Live batch" : "Self-paced"}</span>
        <span className="text-sm font-bold">{c.price ? inr(c.price) : "Free"}</span>
      </div>
      <h3 className="text-lg font-bold leading-snug">{c.title}</h3>
      <p className="text-sm text-slate-600">{c.covers}</p>
      <p className="text-xs text-slate-500">{c.lessons.length} lessons · {c.hours} hours · {c.trainer}{lessonsWithVideo ? ` · ▶ ${lessonsWithVideo} video${lessonsWithVideo === 1 ? "" : "s"}` : ""}</p>
      <div className="mt-auto pt-2">
        {enrolled || c.price === 0 ? (
          <Button className="w-full" variant={highlight ? "gold" : "primary"} onClick={() => { if (seeker && !enrolled) onEnroll(); onOpen(); }}>{enrolled ? "▶ Continue" : "▶ Start free"}</Button>
        ) : seeker ? (
          <Button className="w-full" variant={highlight ? "gold" : "primary"} onClick={onEnroll}>{pending ? "Payment pending · Enter UTR" : `Enrol · ${inr(c.price)}`}</Button>
        ) : (
          <Link href="/login?next=/learn" className="block rounded-full bg-slate-900 px-4 py-2 text-center text-sm font-semibold text-white">Log in to enrol · {inr(c.price)}</Link>
        )}
      </div>
    </Card>
  );
}

function SeminarCard({ s, now, seeker, loggedIn, meId, onToggle, onJoin, onRecordingWatched }: {
  s: Seminar; now: number; seeker: boolean; loggedIn: boolean; meId?: string; onToggle: () => void; onJoin: () => void; onRecordingWatched: () => void;
}) {
  const left = s.seats - s.registered.length;
  const isIn = !!meId && s.registered.includes(meId);
  const went = !!meId && (s.attended ?? []).includes(meId);
  const { start, end } = span(s);
  const opens = start - JOIN_BEFORE_MIN * 60000;
  const ended = now > end;
  const joinable = now >= opens && !ended;
  const course = s.courseId ? courseById(s.courseId) : undefined;
  const [watch, setWatch] = useState(false);
  return (
    <Card className="flex flex-col gap-3">
      <div className="flex gap-4">
        <DateBox d={s.date} />
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            {ended ? <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">Ended</span>
              : <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">● Live{now >= start && !ended ? " now" : ""}</span>}
            <span className="text-xs font-semibold text-slate-500">{s.price ? inr(s.price) : "Free"}</span>
            {went && <span className="text-xs font-semibold text-emerald-700">✓ You attended</span>}
          </div>
          <h3 className="font-bold leading-snug">{s.title}</h3>
          <p className="text-sm text-slate-600">{s.about}</p>
          <p className="text-xs text-slate-500">{fmtDate(s.date)} · {to12(s.time)} · {s.mins} min · {s.trainer}{!ended ? ` · ${left > 0 ? `${left} seats left` : "Full"}` : ""}</p>
          {course && <p className="text-xs text-slate-500">Part of: <b>{course.title}</b>{typeof s.lesson === "number" ? ` · lesson ${s.lesson + 1}` : ""}</p>}
        </div>
      </div>
      {!ended && (
        <div className="flex flex-wrap items-center gap-2">
          {!loggedIn ? (
            <Link href="/login?next=/learn" className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white">Log in to register</Link>
          ) : !seeker ? null : joinable && s.link && (isIn || s.price === 0) ? (
            <Button className="!bg-red-600 !text-white" onClick={onJoin}>Join live class</Button>
          ) : isIn ? (
            <>
              <Button variant="secondary" onClick={onToggle}>✓ Registered · Cancel</Button>
              <p className="text-xs text-slate-500">Join button appears here {JOIN_BEFORE_MIN} min before start.</p>
            </>
          ) : (
            <Button variant="gold" disabled={left <= 0} onClick={onToggle}>{s.price ? `Register · ${inr(s.price)}` : "Register free"}</Button>
          )}
        </div>
      )}
      {ended && s.recording && (watch
        ? <YouTubeLesson videoId={s.recording} title={`Recording: ${s.title}`} onWatched={onRecordingWatched} paid={s.price > 0} />
        : <Button variant="secondary" onClick={() => setWatch(true)}>▶ Watch recording</Button>)}
      {ended && !s.recording && <p className="text-xs text-slate-500">Recording will be added here if available.</p>}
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

