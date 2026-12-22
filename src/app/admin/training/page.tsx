"use client";
import { Fragment, useState } from "react";
import { useStore } from "@/lib/store";
import { COURSES, courseById, FREE_NOW } from "@/lib/config";
import type { CourseId, Seminar } from "@/lib/types";
import { fmtDate, inr, todayISO } from "@/lib/format";
import { to12 } from "@/lib/hiring";
import { Button, Card, PageHeader } from "@/components/ui";

export default function OwnerTraining() {
  const { ready, db, addSeminar } = useStore();
  const [open, setOpen] = useState<string | null>(null);
  const [videos, setVideos] = useState<CourseId | null>(null);
  const blank = { title: "", about: "", courseId: "" as CourseId | "", lesson: "" as string, link: "", date: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10), time: "19:00", mins: 60, trainer: "", seats: 100, price: 0 };
  const [f, setF] = useState(blank);
  if (!ready) return null;

  const name = (id: string) => db.candidates.find((c) => c.id === id)?.contact.fullName ?? id;
  const income = db.payments.filter((p) => (p.kind === "Course fee" || p.kind === "Seminar fee") && p.paidAt).reduce((a, p) => a + p.amount, 0);
  const regs = db.seminars.reduce((a, s) => a + s.registered.length, 0);
  const valid = f.title && f.trainer && f.date >= todayISO();

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Owner" title="Training & live seminars" sub="Schedule sessions, see who registered and track course income." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat n={String(db.seminars.filter((s) => s.date >= todayISO()).length)} l="Upcoming seminars" />
        <Stat n={String(regs)} l="Seminar registrations" />
        <Stat n={String(db.enrollments.length)} l="Course enrolments" />
        <Stat n={inr(income)} l="Training income" />
      </div>

      <Card className="overflow-x-auto">
        <h2 className="text-lg font-bold">Seminars</h2>
        {FREE_NOW && <p className="text-sm text-emerald-700">All courses and sessions are free right now. The fees you set here apply once charging is back on.</p>}
        <table className="mt-4 w-full min-w-[720px] text-left text-sm">
          <thead><tr className="border-b border-slate-200 text-xs uppercase text-slate-500">{["Date", "Title", "Trainer", "Fee", "Seats", "Registered", "Attended", ""].map((h) => <th key={h} className="px-2 py-2">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-slate-100">
            {db.seminars.map((s) => (
              <Fragment key={s.id}>
                <tr>
                  <td className="px-2 py-2.5">{fmtDate(s.date)} · {to12(s.time)}</td>
                  <td className="px-2 py-2.5 font-semibold">{s.title}</td>
                  <td className="px-2 py-2.5">{s.trainer}</td>
                  <td className="px-2 py-2.5">{s.price ? inr(s.price) : "Free"}</td>
                  <td className="px-2 py-2.5">{s.seats}</td>
                  <td className="px-2 py-2.5">{s.registered.length}</td>
                  <td className="px-2 py-2.5">{(s.attended ?? []).length}</td>
                  <td className="px-2 py-2.5"><button className="font-semibold underline" onClick={() => setOpen(open === s.id ? null : s.id)}>{open === s.id ? "Hide" : "Links & attendance"}</button>{!s.link && s.date >= todayISO() && <span className="ml-2 text-xs font-semibold text-rose-600">no link</span>}</td>
                </tr>
                {open === s.id && (
                  <tr><td colSpan={8} className="bg-slate-50 px-3 py-3"><SessionEditor s={s} name={name} /></td></tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </Card>

      <Card className="space-y-3">
        <h2 className="text-lg font-bold">Schedule a new seminar</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input className="sm:col-span-2" placeholder="Title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
          <input placeholder="Trainer" value={f.trainer} onChange={(e) => setF({ ...f, trainer: e.target.value })} />
          <select value={f.courseId} onChange={(e) => setF({ ...f, courseId: e.target.value as CourseId | "", lesson: "" })}><option value="">Linked course (optional)</option>{COURSES.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select>
          {f.courseId && <select value={f.lesson} onChange={(e) => setF({ ...f, lesson: e.target.value })}><option value="">Teaches which lesson? (optional)</option>{courseById(f.courseId).lessons.map((l, i) => <option key={i} value={i}>Lesson {i + 1}: {l}</option>)}</select>}
          <input className="sm:col-span-2" placeholder="Meeting link: Google Meet / Zoom / YouTube Live (https://…)" value={f.link} onChange={(e) => setF({ ...f, link: e.target.value })} />
          <input type="date" min={todayISO()} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
          <input type="time" value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })} />
          <label className="flex items-center gap-2 text-sm">Minutes <input type="number" value={f.mins} onChange={(e) => setF({ ...f, mins: Number(e.target.value) })} className="w-20" /></label>
          <label className="flex items-center gap-2 text-sm">Seats <input type="number" value={f.seats} onChange={(e) => setF({ ...f, seats: Number(e.target.value) })} className="w-20" /></label>
          <label className="flex items-center gap-2 text-sm">Fee ₹ <input type="number" step={50} value={f.price} onChange={(e) => setF({ ...f, price: Number(e.target.value) })} className="w-24" /></label>
          <textarea className="sm:col-span-2 lg:col-span-3" rows={2} placeholder="What attendees will learn" value={f.about} onChange={(e) => setF({ ...f, about: e.target.value })} />
        </div>
        <p className="text-xs text-slate-500">The meeting link is shown only to registered job seekers, as a Join button from 15 minutes before the start. Pressing Join marks attendance. You can add the link later too.</p>
        <Button disabled={!valid} onClick={() => { const { courseId, lesson, link, ...rest } = f; addSeminar({ ...rest, courseId: courseId || undefined, lesson: courseId && lesson !== "" ? Number(lesson) : undefined, link: link.trim() || undefined }); setF(blank); }}>Publish seminar</Button>
      </Card>

      <Card className="overflow-x-auto">
        <h2 className="text-lg font-bold">Courses</h2>
        <table className="mt-4 w-full min-w-[640px] text-left text-sm">
          <thead><tr className="border-b border-slate-200 text-xs uppercase text-slate-500">{["Course", "Format", "Price", "Enrolled", "Completed", "Income", "Videos"].map((h) => <th key={h} className="px-2 py-2">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-slate-100">
            {COURSES.map((c) => {
              const en = db.enrollments.filter((e) => e.courseId === c.id);
              const inc = db.payments.filter((p) => p.kind === "Course fee" && p.paidAt && p.note.includes(c.title)).reduce((a, p) => a + p.amount, 0);
              return (
                <Fragment key={c.id}>
                <tr>
                  <td className="px-2 py-2.5 font-semibold">{c.title}</td><td className="px-2 py-2.5">{c.format}</td>
                  <td className="px-2 py-2.5">{c.price ? inr(c.price) : "Free"}</td><td className="px-2 py-2.5">{en.length}</td>
                  <td className="px-2 py-2.5">{en.filter((e) => e.completedAt).length}</td><td className="px-2 py-2.5">{inr(inc)}</td>
                  <td className="px-2 py-2.5"><button className="font-semibold underline" onClick={() => setVideos(videos === c.id ? null : c.id)}>{(db.courseMedia?.[c.id] ?? []).filter(Boolean).length}/{c.lessons.length} · {videos === c.id ? "Hide" : "Add links"}</button></td>
                </tr>
                {videos === c.id && <tr><td colSpan={7} className="bg-slate-50 px-3 py-3"><VideoEditor courseId={c.id} /></td></tr>}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

function Stat({ n, l }: { n: string; l: string }) {
  return <div className="rounded-3xl bg-white p-5 ring-1 ring-slate-200"><p className="text-2xl font-extrabold">{n}</p><p className="text-sm text-slate-500">{l}</p></div>;
}

/** Owner: paste a YouTube link for each lesson. Course and lesson names stay as they are. */
function VideoEditor({ courseId }: { courseId: CourseId }) {
  const { db, setCourseVideos } = useStore();
  const c = courseById(courseId);
  const saved = db.courseMedia?.[courseId] ?? [];
  const [links, setLinks] = useState(() => c.lessons.map((_, i) => (saved[i] ? `https://youtu.be/${saved[i]}` : "")));
  const [msg, setMsg] = useState("");
  return (
    <div className="space-y-2">
      <p className="text-sm text-slate-600">Paste a YouTube link for each lesson. Videos play inside the site with YouTube&apos;s own player, so views, watch time and ads count on your channel. A lesson is marked done when the job seeker has watched about 90% of it.{c.price ? " This is a paid course: its videos are shown only to enrolled job seekers, without a YouTube link. Upload them as Unlisted (not Public). Note: anyone enrolled can still copy an Unlisted link, so YouTube can't fully stop sharing." : ""}</p>
      {c.lessons.map((l, i) => (
        <label key={i} className="grid items-center gap-2 text-sm sm:grid-cols-[1fr_1.3fr]">
          <span>{i + 1}. {l}</span>
          <input placeholder="https://youtu.be/…" value={links[i]} onChange={(e) => { const n = [...links]; n[i] = e.target.value; setLinks(n); setMsg(""); }} />
        </label>
      ))}
      <div className="flex items-center gap-3">
        <Button onClick={async () => { const err = await setCourseVideos(courseId, links); setMsg(err ?? "Saved ✓"); }}>Save links</Button>
        {msg && <span className={msg.startsWith("Saved") ? "text-sm font-semibold text-emerald-700" : "text-sm font-semibold text-rose-600"}>{msg}</span>}
      </div>
    </div>
  );
}

/** Owner: meeting link, recording and attendance of one live session. */
function SessionEditor({ s, name }: { s: Seminar; name: (id: string) => string }) {
  const { updateSeminar, setAttendance } = useStore();
  const [link, setLink] = useState(s.link ?? "");
  const [rec, setRec] = useState(s.recording ? `https://youtu.be/${s.recording}` : "");
  const course = s.courseId ? courseById(s.courseId) : undefined;
  const people = [...new Set([...s.registered, ...(s.attended ?? [])])];
  return (
    <div className="space-y-3 text-sm">
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="space-y-1"><span className="text-xs font-semibold text-slate-500">Meeting link (Meet / Zoom / YouTube Live)</span><input className="w-full" placeholder="https://meet.google.com/…" value={link} onChange={(e) => setLink(e.target.value)} /></label>
        <label className="space-y-1"><span className="text-xs font-semibold text-slate-500">Recording (YouTube link, after the session)</span><input className="w-full" placeholder="https://youtu.be/…" value={rec} onChange={(e) => setRec(e.target.value)} /></label>
        {course && (
          <label className="space-y-1 sm:col-span-2"><span className="text-xs font-semibold text-slate-500">Lesson of {course.title} taught in this session</span>
            <select className="w-full" value={s.lesson ?? ""} onChange={(e) => updateSeminar(s.id, { lesson: e.target.value === "" ? undefined : Number(e.target.value) })}>
              <option value="">None</option>{course.lessons.map((l, i) => <option key={i} value={i}>Lesson {i + 1}: {l}</option>)}
            </select>
          </label>
        )}
      </div>
      <Button variant="secondary" onClick={() => updateSeminar(s.id, { link: link.trim(), recording: rec.trim() })}>Save links</Button>
      <div>
        <p className="font-semibold">Attendance</p>
        <p className="text-xs text-slate-500">Ticked automatically when a job seeker presses Join. You can change it.{course && typeof s.lesson === "number" ? ` Ticking also finishes lesson ${s.lesson + 1} of ${course.title} for them.` : ""}</p>
        {people.length === 0 && <p className="mt-1 text-slate-500">No registrations yet.</p>}
        <ul className="mt-2 grid gap-1 sm:grid-cols-2">
          {people.map((id) => (
            <li key={id}><label className="flex items-center gap-2"><input type="checkbox" checked={(s.attended ?? []).includes(id)} onChange={(e) => setAttendance(s.id, id, e.target.checked)} />{name(id)}</label></li>
          ))}
        </ul>
      </div>
    </div>
  );
}
