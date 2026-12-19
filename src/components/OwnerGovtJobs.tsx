"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { fmtDate } from "@/lib/format";
import { ALL_INDIA, GOVT_CATEGORIES, STATES, govtSlug, govtStatus, type GovtJob } from "@/lib/govtJobs";
import { DEFAULT_GOVT_FEEDS, type GovtFeedSetting } from "@/lib/govtFeeds";
import { Button, Card, cx } from "./ui";
import { GovtStatusPill } from "./GovtJobs";

type Form = Omit<GovtJob, "id" | "createdAt" | "updatedAt" | "posts"> & { posts: string };
const EMPTY: Form = {
  title: "", org: "", category: "Banking", state: ALL_INDIA, posts: "", qualification: "", ageLimit: "", fee: "", salary: "",
  startDate: "", lastDate: "", examDate: "", selection: "", details: "", applyUrl: "", notificationUrl: "", featured: false,
};
const toForm = (j: Partial<GovtJob>): Form => {
  const f = { ...EMPTY };
  for (const k of Object.keys(EMPTY) as (keyof Form)[]) if (k !== "posts" && j[k] !== undefined) (f as Record<string, unknown>)[k] = j[k];
  return { ...f, posts: j.posts ? String(j.posts) : "" };
};
type FeedStatus = { fetchedAt: string; errors: string[]; added: number };
type Data = { jobs: GovtJob[]; feeds: GovtFeedSetting; feedStatus: FeedStatus };

// Owner: add government job notices by hand from the official notification. They show on /govt-jobs for everyone.
export function OwnerGovtJobs() {
  const [jobs, setJobs] = useState<GovtJob[] | null>(null);
  const [feeds, setFeeds] = useState<GovtFeedSetting>(DEFAULT_GOVT_FEEDS);
  const [feedText, setFeedText] = useState("");
  const [wordText, setWordText] = useState("");
  const [feedStatus, setFeedStatus] = useState<FeedStatus | null>(null);
  const [feedMsg, setFeedMsg] = useState("");
  const [link, setLink] = useState("");
  const [f, setF] = useState<Form>(EMPTY);
  const [editing, setEditing] = useState<string>("");
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const take = (d: Data) => {
    setJobs(d.jobs ?? []);
    if (d.feeds) { setFeeds(d.feeds); setFeedText(d.feeds.feeds.join("\n")); setWordText(d.feeds.words.join(", ")); }
    if (d.feedStatus) setFeedStatus(d.feedStatus);
  };
  useEffect(() => { fetch("/api/govt-jobs", { cache: "no-store" }).then((r) => r.json()).then(take).catch(() => setJobs([])); }, []);

  /** POST to the API. Shows the error (or `done`) in the given message line; returns the reply when it worked. */
  const post = async (body: unknown, done: string, say: (m: string) => void = setMsg) => {
    setBusy(true); say("");
    try {
      const r = await fetch("/api/govt-jobs", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const d = await r.json();
      if (!d.ok) { say(d.error ?? "Could not save."); return undefined; }
      if (d.jobs) take(d);
      say(done); return d;
    } catch { say("No internet connection."); return undefined; } finally { setBusy(false); }
  };
  const send = async (body: unknown, done: string) => !!(await post(body, done));
  const readLink = async () => {
    const d = await post({ read: link }, "");
    if (d?.draft) {
      // Keep what the owner already typed; fill the rest from the notice.
      const got = toForm(d.draft);
      const merged = { ...f };
      for (const k of Object.keys(got) as (keyof Form)[]) if (got[k] && (!merged[k] || merged[k] === EMPTY[k])) (merged as Record<string, unknown>)[k] = got[k];
      if (!merged.applyUrl && !d.draft.notificationUrl) merged.applyUrl = link;
      if (!merged.notificationUrl && d.draft.notificationUrl) merged.notificationUrl = d.draft.notificationUrl;
      setF(merged);
      setMsg(`Filled ${d.found} detail${d.found === 1 ? "" : "s"} from the notice. Check every field against the notice, then save.`);
    }
  };
  const saveFeeds = (on: boolean) => post(
    { feeds: { ...feeds, on, feeds: feedText.split(/\s+/), words: wordText.split(",") } },
    on ? "Saved. Feeds checked." : "Saved. Auto-find is off.", setFeedMsg,
  );
  const save = async () => {
    const wasDraft = !!jobs?.find((j) => j.id === editing)?.draft;
    if (await send({ id: editing || undefined, job: { ...f, posts: Number(f.posts) || 0 } }, editing && !wasDraft ? "Notice updated." : "Saved. It is live on Govt Jobs.")) {
      setF(EMPTY); setEditing(""); setOpen(false); setLink("");
    }
  };
  const edit = (j: GovtJob) => { setF(toForm(j)); setEditing(j.id); setOpen(true); setLink(j.draft ? j.notificationUrl || j.applyUrl : ""); setMsg(j.draft ? "Found automatically. Open the link, check every field, fill what is missing, then Publish." : ""); window.scrollTo({ top: 0, behavior: "smooth" }); };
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
  const live = jobs.filter((j) => !j.draft && govtStatus(j) !== "closed").length;
  const waiting = jobs.filter((j) => j.draft).length;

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
            <div className="rounded-2xl bg-amber-50 p-4 ring-1 ring-amber-200">
              <p className="text-sm font-semibold">Fill from the official notice</p>
              <p className="text-xs text-slate-600">Paste the link to the notification PDF or the department&apos;s page. We read it and fill the form; you check and save.</p>
              <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                <input className="w-full" placeholder="https://…/notification.pdf" value={link} onChange={(e) => setLink(e.target.value)} />
                <Button variant="secondary" className="shrink-0 whitespace-nowrap" disabled={busy || !link.trim()} onClick={readLink}>{busy ? "Reading…" : "Fill form"}</Button>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {input("title", "Post name *", "e.g. SSC CGL 2027 – Combined Graduate Level", true)}
              {input("org", "Department / recruiting body *", "e.g. Staff Selection Commission")}
              <label className="block text-sm"><span className="font-semibold">Category</span>
                <select className="mt-1 w-full" value={f.category} onChange={(e) => set("category", e.target.value as Form["category"])}>{GOVT_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
              <label className="block text-sm"><span className="font-semibold">Where</span>
                <select className="mt-1 w-full" value={f.state} onChange={(e) => set("state", e.target.value)}>{STATES.map((s) => <option key={s}>{s}</option>)}</select></label>
              <label className="block text-sm"><span className="font-semibold">Total posts</span>
                <input inputMode="numeric" className="mt-1 w-full" placeholder="e.g. 17727 (empty = not announced)" value={f.posts} onChange={(e) => set("posts", e.target.value.replace(/\D/g, "").slice(0, 7))} /></label>
              {input("qualification", "Qualification", "e.g. Graduate in any subject", true)}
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
                <textarea rows={4} className="mt-1 w-full" placeholder={"Posts include Clerk, Assistant and Inspector\nApply online only"} value={f.details} onChange={(e) => set("details", e.target.value)} /></label>
              <label className="flex items-center gap-2 text-sm font-semibold sm:col-span-2">
                <input type="checkbox" checked={f.featured} onChange={(e) => set("featured", e.target.checked)} /> Featured (shows a ★ tag and comes first)
              </label>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button disabled={busy} onClick={save}>{editing ? (jobs?.find((j) => j.id === editing)?.draft ? "Publish" : "Save changes") : "Add notice"}</Button>
              <Button variant="ghost" disabled={busy} onClick={() => { setF(EMPTY); setEditing(""); setOpen(false); setMsg(""); setLink(""); }}>Cancel</Button>
            </div>
          </>
        )}
        {msg && <p className="text-sm font-semibold text-slate-700">{msg}</p>}
      </Card>

      <Card className="space-y-3">
        <h2 className="text-lg font-bold">{live} open{waiting ? ` · ${waiting} waiting for your check` : ""} · {jobs.length} total</h2>
        <ul className="divide-y divide-slate-100">
          {jobs.map((j) => (
            <li key={j.id} className={cx("flex flex-wrap items-start justify-between gap-3 py-3 text-sm", !j.draft && govtStatus(j) === "closed" && "opacity-60")}>
              <div className="min-w-0">
                {j.draft
                  ? <a href={j.sourceUrl || j.applyUrl} target="_blank" rel="noopener nofollow" className="font-semibold underline">{j.title}</a>
                  : <Link href={`/govt-jobs/${govtSlug(j)}`} target="_blank" className="font-semibold underline">{j.title}</Link>}
                <p className="text-slate-500">{[j.org, j.category, j.state, j.posts ? `${j.posts.toLocaleString("en-IN")} posts` : "", j.lastDate ? `last date ${fmtDate(j.lastDate)}` : "last date not found", j.sourceUrl ? "auto-found" : ""].filter(Boolean).join(" · ")}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {j.draft ? <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-xs font-bold text-violet-800">Needs check</span> : <GovtStatusPill j={j} />}
                <button disabled={busy} className={cx("rounded-full border px-3 py-1 text-xs font-semibold", j.draft ? "border-slate-900 bg-slate-900 text-white" : "border-slate-300")} onClick={() => edit(j)}>{j.draft ? "Check & publish" : "Edit"}</button>
                <button disabled={busy} className="rounded-full border border-rose-300 px-3 py-1 text-xs font-semibold text-rose-700" onClick={() => { if (window.confirm(`Remove "${j.title}"?`)) send({ remove: j.id }, "Removed."); }}>Remove</button>
              </div>
            </li>
          ))}
        </ul>
        {jobs.length === 0 && <p className="text-sm text-slate-500">No notices yet. Add the first one above.</p>}
      </Card>
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">Auto-find new notices</h2>
          <span className={cx("rounded-full px-3 py-1 text-xs font-bold", feeds.on ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600")}>{feeds.on ? "ON" : "OFF"}</span>
        </div>
        <p className="text-sm text-slate-600">
          The site checks these feeds every 6 hours, opens each new notice, reads its dates, posts, fee and eligibility, and adds it here.
          Easiest feed: make a <a className="font-semibold underline" href="https://www.google.com/alerts" target="_blank" rel="noopener">Google Alert</a> (e.g. <i>recruitment notification site:gov.in</i>), choose &quot;Deliver to: RSS feed&quot;, and paste its feed link. Any department&apos;s RSS feed works too.
        </p>
        <label className="block text-sm"><span className="font-semibold">Feed links (one per line, up to 10)</span>
          <textarea rows={3} className="mt-1 w-full" placeholder="https://www.google.com/alerts/feeds/…" value={feedText} onChange={(e) => { setFeedText(e.target.value); setFeedMsg(""); }} /></label>
        <label className="block text-sm"><span className="font-semibold">Only take titles with these words (comma separated, empty = all)</span>
          <input className="mt-1 w-full" value={wordText} onChange={(e) => { setWordText(e.target.value); setFeedMsg(""); }} /></label>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" className="mt-1" checked={feeds.autoPublish} onChange={(e) => { setFeeds({ ...feeds, autoPublish: e.target.checked }); setFeedMsg(""); }} />
          <span><b>Publish automatically</b> when the last date was found. Otherwise new notices wait under &quot;Needs check&quot; until you press Check &amp; publish. Auto-read details can be wrong, so checking is safer.</span>
        </label>
        <div className="flex flex-wrap gap-2">
          <Button disabled={busy} onClick={() => saveFeeds(true)}>{feeds.on ? "Save and check now" : "Switch on"}</Button>
          {feeds.on && <Button variant="secondary" disabled={busy} onClick={() => post({ refreshFeeds: true }, "Checked.", setFeedMsg)}>Check now</Button>}
          {feeds.on && <Button variant="ghost" disabled={busy} onClick={() => saveFeeds(false)}>Switch off</Button>}
        </div>
        {busy && feeds.on && <p className="text-xs text-slate-500">Checking can take a minute when there are many new notices.</p>}
        {feedMsg && <p className="text-sm font-semibold text-slate-700">{feedMsg}</p>}
        {feedStatus?.fetchedAt && <p className="text-xs text-slate-500">Last checked {new Date(feedStatus.fetchedAt).toLocaleString("en-IN")} · {feedStatus.added} new notice{feedStatus.added === 1 ? "" : "s"} added</p>}
        {feedStatus && feedStatus.errors.length > 0 && (
          <ul className="list-disc rounded-xl bg-red-50 p-3 pl-8 text-sm text-red-800">{feedStatus.errors.slice(0, 10).map((e, i) => <li key={i}>{e}</li>)}</ul>
        )}
      </Card>
    </div>
  );
}
