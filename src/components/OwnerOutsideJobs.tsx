"use client";
import { useEffect, useState } from "react";
import { DEFAULT_OUTSIDE, SOURCE_NAME, type OutsideCache, type OutsideSetting } from "@/lib/outsideJobs";
import { Button, Card, cx } from "./ui";

type OwnerData = { setting: OutsideSetting; cache: OutsideCache; clicks: Record<string, number> };

// Owner: jobs on other websites. Picked company jobs always show; Adzuna / Jooble are off until a free API key is added.
export function OwnerOutsideJobs() {
  const [data, setData] = useState<OwnerData | null>(null);
  const [f, setF] = useState<OutsideSetting>(DEFAULT_OUTSIDE);
  const [searches, setSearches] = useState(DEFAULT_OUTSIDE.searches.join("\n"));
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [showHidden, setShowHidden] = useState(false);

  const take = (d: OwnerData) => { setData(d); setF(d.setting); setSearches(d.setting.searches.join("\n")); };
  useEffect(() => { fetch("/api/outside-jobs", { cache: "no-store" }).then((r) => r.json()).then((d) => d.ok && d.setting && take(d)).catch(() => {}); }, []);

  const send = async (body: unknown, done: string) => {
    setBusy(true); setMsg("");
    try {
      const r = await fetch("/api/outside-jobs", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const d = await r.json();
      if (!d.ok) setMsg(d.error ?? "Could not save."); else { take(d); setMsg(done); }
    } catch { setMsg("No internet connection."); } finally { setBusy(false); }
  };
  const save = (on: boolean) => send({ setting: { ...f, on, searches: searches.split("\n") } }, on ? "Saved. Jobs fetched." : "Saved. Outside jobs are off.");

  if (!data) return <Card className="text-sm text-slate-500">Loading…</Card>;
  const hidden = new Set(data.setting.hidden);
  const jobs = data.cache.jobs.filter((j) => showHidden || !hidden.has(j.id));
  const today = new Date().toISOString().slice(0, 10);
  const input = (k: "adzunaId" | "adzunaKey" | "joobleKey" | "location", label: string, ph: string) => (
    <label className="block text-sm"><span className="font-semibold">{label}</span>
      <input className="mt-1 w-full" placeholder={ph} value={f[k]} onChange={(e) => { setF({ ...f, [k]: e.target.value.trim() }); setMsg(""); }} /></label>
  );

  return (
    <div className="space-y-6">
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">Jobs from Adzuna and Jooble</h2>
          <span className={cx("rounded-full px-3 py-1 text-xs font-bold", data.setting.on ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600")}>{data.setting.on ? "ON" : "OFF"}</span>
        </div>
        <p className="text-sm text-slate-600">
          Jobs picked from company websites always show under &quot;Jobs on other websites&quot; on the Jobs page; remove any of them below. This switch adds jobs from Adzuna and Jooble too. Both give a free key:
          {" "}<a className="font-semibold underline" href="https://developer.adzuna.com/signup" target="_blank" rel="noopener">Adzuna sign-up</a> (App ID + App Key) and
          {" "}<a className="font-semibold underline" href="https://in.jooble.org/api/about" target="_blank" rel="noopener">Jooble API key</a>. One of the two is enough.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          {input("adzunaId", "Adzuna App ID", "e.g. 1a2b3c4d")}
          {input("adzunaKey", "Adzuna App Key", "32 letters and digits")}
          {input("joobleKey", "Jooble API key", "from in.jooble.org/api/about")}
          {input("location", "Where (empty = all India)", "e.g. Delhi")}
        </div>
        <label className="block text-sm"><span className="font-semibold">Searches (one per line, up to 8)</span>
          <textarea rows={4} className="mt-1 w-full" value={searches} onChange={(e) => { setSearches(e.target.value); setMsg(""); }} /></label>
        <p className="text-xs text-slate-500">The list is fetched again every 6 hours when someone opens the Jobs page. Jooble&apos;s free key allows 100 searches a day.</p>
        <div className="flex flex-wrap gap-2">
          <Button disabled={busy} onClick={() => save(true)}>{data.setting.on ? "Save and fetch now" : "Switch on"}</Button>
          {data.setting.on && <Button variant="secondary" disabled={busy} onClick={() => send({ refresh: true }, "Fetched again.")}>Fetch now</Button>}
          {data.setting.on && <Button variant="ghost" disabled={busy} onClick={() => save(false)}>Switch off</Button>}
        </div>
        {msg && <p className="text-sm font-semibold text-slate-700">{msg}</p>}
      </Card>

      <Card className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">{data.cache.jobs.length - [...hidden].filter((id) => data.cache.jobs.some((j) => j.id === id)).length} jobs showing</h2>
          <p className="text-sm text-slate-500">Apply clicks: {data.clicks[today] ?? 0} today · {data.clicks.total ?? 0} total</p>
        </div>
        {data.cache.fetchedAt && <p className="text-xs text-slate-500">Last fetched {new Date(data.cache.fetchedAt).toLocaleString("en-IN")}</p>}
        {data.cache.errors.length > 0 && (
          <ul className="list-disc rounded-xl bg-red-50 p-3 pl-8 text-sm text-red-800">{data.cache.errors.slice(0, 8).map((e, i) => <li key={i}>{e}</li>)}</ul>
        )}
        {hidden.size > 0 && <button className="text-sm font-semibold underline" onClick={() => setShowHidden(!showHidden)}>{showHidden ? "Hide removed jobs" : `Show ${hidden.size} removed`}</button>}
        <ul className="divide-y divide-slate-100">
          {jobs.slice(0, 200).map((j) => (
            <li key={j.id} className={cx("flex items-start justify-between gap-3 py-2 text-sm", hidden.has(j.id) && "opacity-50")}>
              <div className="min-w-0">
                <a href={j.url} target="_blank" rel="noopener nofollow" className="font-semibold underline">{j.title}</a>
                <p className="text-slate-500">{[j.company, j.city, j.salary, SOURCE_NAME[j.source], j.postedAt].filter(Boolean).join(" · ")}</p>
              </div>
              <button disabled={busy} className="shrink-0 rounded-full border border-slate-300 px-3 py-1 text-xs font-semibold" onClick={() => send(hidden.has(j.id) ? { unhide: j.id } : { hide: j.id }, hidden.has(j.id) ? "Shown again." : "Removed from the Jobs page.")}>
                {hidden.has(j.id) ? "Show again" : "Remove"}
              </button>
            </li>
          ))}
        </ul>
        {jobs.length === 0 && <p className="text-sm text-slate-500">No jobs yet. Add a key and switch on.</p>}
      </Card>
    </div>
  );
}
