"use client";
import { Fragment, useState } from "react";
import { useStore } from "@/lib/store";
import { COURSES } from "@/lib/config";
import type { CourseId } from "@/lib/types";
import { fmtDate, inr, todayISO } from "@/lib/format";
import { to12 } from "@/lib/hiring";
import { Button, Card, PageHeader } from "@/components/ui";

export default function OwnerTraining() {
  const { ready, db, addSeminar } = useStore();
  const [open, setOpen] = useState<string | null>(null);
  const blank = { title: "", about: "", courseId: "" as CourseId | "", date: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10), time: "19:00", mins: 60, trainer: "", seats: 100, price: 0 };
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
        <table className="mt-4 w-full min-w-[720px] text-left text-sm">
          <thead><tr className="border-b border-slate-200 text-xs uppercase text-slate-500">{["Date", "Title", "Trainer", "Fee", "Seats", "Registered", ""].map((h) => <th key={h} className="px-2 py-2">{h}</th>)}</tr></thead>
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
                  <td className="px-2 py-2.5"><button className="font-semibold underline" onClick={() => setOpen(open === s.id ? null : s.id)}>{open === s.id ? "Hide" : "Who"}</button></td>
                </tr>
                {open === s.id && (
                  <tr><td colSpan={7} className="bg-slate-50 px-3 py-2 text-sm text-slate-600">{s.registered.length ? s.registered.map(name).join(", ") : "No registrations yet."}</td></tr>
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
          <select value={f.courseId} onChange={(e) => setF({ ...f, courseId: e.target.value as CourseId | "" })}><option value="">Linked course (optional)</option>{COURSES.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select>
          <input type="date" min={todayISO()} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
          <input type="time" value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })} />
          <label className="flex items-center gap-2 text-sm">Minutes <input type="number" value={f.mins} onChange={(e) => setF({ ...f, mins: Number(e.target.value) })} className="w-20" /></label>
          <label className="flex items-center gap-2 text-sm">Seats <input type="number" value={f.seats} onChange={(e) => setF({ ...f, seats: Number(e.target.value) })} className="w-20" /></label>
          <label className="flex items-center gap-2 text-sm">Fee ₹ <input type="number" step={50} value={f.price} onChange={(e) => setF({ ...f, price: Number(e.target.value) })} className="w-24" /></label>
          <textarea className="sm:col-span-2 lg:col-span-3" rows={2} placeholder="What attendees will learn" value={f.about} onChange={(e) => setF({ ...f, about: e.target.value })} />
        </div>
        <Button disabled={!valid} onClick={() => { const { courseId, ...rest } = f; addSeminar({ ...rest, courseId: courseId || undefined }); setF(blank); }}>Publish seminar</Button>
      </Card>

      <Card className="overflow-x-auto">
        <h2 className="text-lg font-bold">Courses</h2>
        <table className="mt-4 w-full min-w-[640px] text-left text-sm">
          <thead><tr className="border-b border-slate-200 text-xs uppercase text-slate-500">{["Course", "Format", "Price", "Enrolled", "Completed", "Income"].map((h) => <th key={h} className="px-2 py-2">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-slate-100">
            {COURSES.map((c) => {
              const en = db.enrollments.filter((e) => e.courseId === c.id);
              const inc = db.payments.filter((p) => p.kind === "Course fee" && p.paidAt && p.note.includes(c.title)).reduce((a, p) => a + p.amount, 0);
              return (
                <tr key={c.id}>
                  <td className="px-2 py-2.5 font-semibold">{c.title}</td><td className="px-2 py-2.5">{c.format}</td>
                  <td className="px-2 py-2.5">{c.price ? inr(c.price) : "Free"}</td><td className="px-2 py-2.5">{en.length}</td>
                  <td className="px-2 py-2.5">{en.filter((e) => e.completedAt).length}</td><td className="px-2 py-2.5">{inr(inc)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

function Stat({ n, l }: { n: string; l: string }) {
  return <div className="rounded-3xl border border-slate-200 bg-white p-5"><p className="text-2xl font-extrabold">{n}</p><p className="text-sm text-slate-500">{l}</p></div>;
}
