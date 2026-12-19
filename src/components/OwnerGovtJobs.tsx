"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { fmtDate } from "@/lib/format";
import { ALL_INDIA, GOVT_CATEGORIES, STATES, govtSlug, govtStatus, type GovtJob } from "@/lib/govtJobs";
import { Button, Card, cx } from "./ui";
import { GovtStatusPill } from "./GovtJobs";

type Form = Omit<GovtJob, "id" | "createdAt" | "updatedAt" | "posts"> & { posts: string };
const EMPTY: Form = {
  title: "", org: "", category: "Banking", state: ALL_INDIA, posts: "", qualification: "", ageLimit: "", fee: "", salary: "",
  startDate: "", lastDate: "", examDate: "", selection: "", details: "", applyUrl: "", notificationUrl: "", forAccountants: false,
};
const toForm = (j: GovtJob): Form => ({ ...j, posts: j.posts ? String(j.posts) : "" });

// Owner: add government job notices by hand from the official notification. They show on /govt-jobs for everyone.
export function OwnerGovtJobs() {
  const [jobs, setJobs] = useState<GovtJob[] | null>(null);
  const [f, setF] = useState<Form>(EMPTY);
  const [editing, setEditing] = useState<string>("");
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => { fetch("/api/govt-jobs", { cache: "no-store" }).then((r) => r.json()).then((d) => setJobs(d.jobs ?? [])).catch(() => setJobs([])); }, []);

  const send = async (body: unknown, done: string) => {
    setBusy(true); setMsg("");
    try {
      const r = await fetch("/api/govt-jobs", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const d = await r.json();
      if (!d.ok) { setMsg(d.error ?? "Could not save."); return false; }
      setJobs(d.jobs); setMsg(done); return true;
    } catch { setMsg("No internet connection."); return false; } finally { setBusy(false); }
  };
  const save = async () => {
    if (await send({ id: editing || undefined, job: { ...f, posts: Number(f.posts) || 0 } }, editing ? "Notice updated." : "Notice added. It is live on Govt Jobs.")) {
      setF(EMPTY); setEditing(""); setOpen(false);
    }
  };
  const edit = (j: GovtJob) => { setF(toForm(j)); setEditing(j.id); setOpen(true); setMsg(""); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const set = <K extends keyof Form>(k: K, v: Form[K]) => { setF({ ...f, [k]: v }); setMsg(""); };
  const input = (k: "title" | "org" | "qualification" | "ageLimit" | "fee" | "salary" | "selection" | "applyUrl" | "notificationUrl", label: string, ph: string, wide = false) => (
    <label className={cx("block text-sm", wide && "sm:col-span-2")}><span className="font-semibold">{label}</span>
      <input className="mt-1 w-full" placeholder={ph} value={f[k]} onChange={(e) => set(k, e.target.value)} /></label>
  );
  const dateIn = (k: "startDate" | "lastDate" | "examDate", label: string) => (
    <label className="block text-sm"><span className="font-semibold">{label}</span>
      <input type="date" className="mt-1 w-full" value={f[k]} onChange={(e) => set(k, e.target.value)} /></label>
  );

  if (!jobs) return <Card className="text-sm text-slate-500">Loading…</Card>;
  const live = jobs.filter((j) => govtStatus(j) !== "closed").length;

  return (
    <div className="space-y-6">
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">{editing ? "Change government job notice" : "Government jobs"}</h2>
          <Link href="/govt-jobs" target="_blank" className="text-sm font-semibold text-amber-700">Open public page ↗</Link>
        </div>
        <p className="text-sm text-slate-600">
          Add sarkari job notices from the official notification (department website, employmentnews.gov.in, ncs.gov.in). Everyone can see them on Govt Jobs, even without login.
          Apply opens the official site. A notice shows as Closed after its last date and drops off the page 30 days later.
        </p>
        {!open ? (
          <Button onClick={() => { setOpen(true); setMsg(""); }}>+ Add a notice</Button>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              {input("title", "Post name *", "e.g. SSC CGL 2027 – Combined Graduate Level", true)}
              {input("org", "Department / recruiting body *", "e.g. Staff Selection Commission")}
              <label className="block text-sm"><span className="font-semibold">Category</span>
                <select className="mt-1 w-full" value={f.category} onChange={(e) => set("category", e.target.value as Form["category"])}>{GOVT_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
              <label className="block text-sm"><span className="font-semibold">Where</span>
                <select className="mt-1 w-full" value={f.state} onChange={(e) => set("state", e.target.value)}>{STATES.map((s) => <option key={s}>{s}</option>)}</select></label>
              <label className="block text-sm"><span className="font-semibold">Total posts</span>
                <input inputMode="numeric" className="mt-1 w-full" placeholder="e.g. 17727 (empty = not announced)" value={f.posts} onChange={(e) => set("posts", e.target.value.replace(/\D/g, "").slice(0, 7))} /></label>
              {input("qualification", "Qualification", "e.g. Graduate in any subject; B.Com / CA Inter preferred", true)}
              {input("ageLimit", "Age limit", "e.g. 18–32 years (relaxation as per rules)")}
              {input("fee", "Application fee", "e.g. ₹100; SC/ST/Women: free")}
              {input("salary", "Pay", "e.g. Level 4–7 (₹25,500 – ₹1,51,100)")}
              {input("selection", "Selection process", "e.g. Tier 1 + Tier 2 exam, document check")}
              {dateIn("startDate", "Apply from")}
              {dateIn("lastDate", "Last date *")}
              {dateIn("examDate", "Exam date")}
              <div />
              {input("applyUrl", "Official apply link *", "https://ssc.gov.in/…", true)}
              {input("notificationUrl", "Official notification PDF", "https://…/notice.pdf", true)}
              <label className="block text-sm sm:col-span-2"><span className="font-semibold">Other points (one per line)</span>
                <textarea rows={4} className="mt-1 w-full" placeholder={"Posts include Assistant Audit Officer and Accountant\nApply online only"} value={f.details} onChange={(e) => set("details", e.target.value)} /></label>
              <label className="flex items-center gap-2 text-sm font-semibold sm:col-span-2">
                <input type="checkbox" checked={f.forAccountants} onChange={(e) => set("forAccountants", e.target.checked)} /> Good for accountants (shows a tag and comes first)
              </label>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button disabled={busy} onClick={save}>{editing ? "Save changes" : "Add notice"}</Button>
              <Button variant="ghost" disabled={busy} onClick={() => { setF(EMPTY); setEditing(""); setOpen(false); setMsg(""); }}>Cancel</Button>
            </div>
          </>
        )}
        {msg && <p className="text-sm font-semibold text-slate-700">{msg}</p>}
      </Card>

      <Card className="space-y-3">
        <h2 className="text-lg font-bold">{live} open · {jobs.length} total</h2>
        <ul className="divide-y divide-slate-100">
          {jobs.map((j) => (
            <li key={j.id} className={cx("flex flex-wrap items-start justify-between gap-3 py-3 text-sm", govtStatus(j) === "closed" && "opacity-60")}>
              <div className="min-w-0">
                <Link href={`/govt-jobs/${govtSlug(j)}`} target="_blank" className="font-semibold underline">{j.title}</Link>
                <p className="text-slate-500">{[j.org, j.category, j.state, j.posts ? `${j.posts.toLocaleString("en-IN")} posts` : "", `last date ${fmtDate(j.lastDate)}`].filter(Boolean).join(" · ")}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <GovtStatusPill j={j} />
                <button disabled={busy} className="rounded-full border border-slate-300 px-3 py-1 text-xs font-semibold" onClick={() => edit(j)}>Edit</button>
                <button disabled={busy} className="rounded-full border border-rose-300 px-3 py-1 text-xs font-semibold text-rose-700" onClick={() => { if (window.confirm(`Remove "${j.title}"?`)) send({ remove: j.id }, "Removed."); }}>Remove</button>
              </div>
            </li>
          ))}
        </ul>
        {jobs.length === 0 && <p className="text-sm text-slate-500">No notices yet. Add the first one above.</p>}
      </Card>
    </div>
  );
}
