"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { SALARY_SLABS, BRAND } from "@/lib/config";
import { Card, PageHeader, PostedAgo, cx } from "@/components/ui";
import { StagePill } from "@/components/HiringRoom";
import { OutsideJobs } from "@/components/OutsideJobs";
import { CompanyLogo, SaveHeart, matchScore, matchTone } from "@/components/JobBits";

type View = "all" | "match" | "saved";

export default function Jobs() {
  const { ready, db, me, updateCandidate } = useStore();
  const [q, setQ] = useState("");
  const [city, setCity] = useState("");
  const [slab, setSlab] = useState("");
  const [view, setView] = useState<View>("all");
  const saved = useMemo(() => new Set(me?.savedJobs ?? []), [me]);

  const jobs = useMemo(() => {
    if (!me) return [];
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return db.requirements
      .filter((r) => db.companies.find((c) => c.id === r.companyId)?.approved)
      .map((r) => ({ r, score: matchScore(r, me), app: db.hirings.find((h) => h.candidateId === me.id && h.companyId === r.companyId) }))
      .filter(({ r }) => words.every((w) => [r.role, r.company, r.city, ...r.skills].join(" ").toLowerCase().includes(w)))
      .filter((x) => !city || x.r.city === city)
      .filter((x) => !slab || x.r.slabId === slab)
      .filter((x) => view !== "match" || x.score >= 60)
      .filter((x) => view !== "saved" || saved.has(x.r.id))
      .sort((a, b) => b.score - a.score || b.r.createdAt.localeCompare(a.r.createdAt));
  }, [db, me, q, city, slab, view, saved]);

  if (!ready || !me) return null;
  const cities = [...new Set(db.requirements.map((r) => r.city))].sort();
  const toggleSave = (id: string) => updateCandidate(me.id, { savedJobs: saved.has(id) ? [...saved].filter((x) => x !== id) : [...saved, id] });

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="For job seekers" title="Jobs for you" sub={`Jobs from verified companies. Apply with your ${BRAND} resume in one tap; your phone and email stay private until the company accepts.`} />

      {/* Search: role, company, skill or city */}
      <label className="flex min-h-12 min-w-0 items-center gap-3 rounded-full border border-slate-300 bg-white px-4 shadow-sm focus-within:border-slate-900">
        <span aria-hidden className="text-slate-400">🔍</span>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search role, company, skill or city" aria-label="Search jobs"
          className="h-12 w-full min-w-0 !border-0 !bg-transparent !px-0 !text-base !ring-0 placeholder:text-slate-400" />
        {q && <button onClick={() => setQ("")} className="text-sm font-semibold text-slate-500" aria-label="Clear search">✕</button>}
      </label>

      {/* Filters: one swipeable row of chips */}
      <div className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        <button onClick={() => setView("all")} className={chip(view === "all")} aria-pressed={view === "all"}>All</button>
        <button onClick={() => setView(view === "match" ? "all" : "match")} className={chip(view === "match")} aria-pressed={view === "match"}>Strong matches</button>
        <button onClick={() => setView(view === "saved" ? "all" : "saved")} className={chip(view === "saved")} aria-pressed={view === "saved"}>♥ Saved{saved.size ? ` (${saved.size})` : ""}</button>
        <select aria-label="City" value={city} onChange={(e) => setCity(e.target.value)} className={chip(!!city)}><option value="">All cities</option>{cities.map((c) => <option key={c}>{c}</option>)}</select>
        <select aria-label="Salary" value={slab} onChange={(e) => setSlab(e.target.value)} className={cx(chip(!!slab), "max-w-44")}><option value="">Any salary</option>{SALARY_SLABS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select>
      </div>
      <p className="text-sm text-slate-500">{jobs.length} job{jobs.length === 1 ? "" : "s"}</p>

      {/* Short cards: about four per phone screen. Tap a card for the full job. */}
      <div className="grid gap-3 md:grid-cols-2">
        {jobs.map(({ r, score, app }) => {
          const extra = r.skills.length - 3;
          return (
            <Link key={r.id} href={`/jobs/${r.id}`} className="lift rise flex min-w-0 gap-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-[0_10px_28px_-18px_rgba(15,23,42,.45)]">
              <CompanyLogo name={r.company} />
              <div className="min-w-0 flex-1">
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate text-base font-bold leading-snug">{r.role}</h2>
                    <p className="truncate text-sm text-slate-500">{r.company} <span className="text-emerald-600" title="Verified company">✓</span> · {r.city}</p>
                  </div>
                  <SaveHeart on={saved.has(r.id)} onToggle={() => toggleSave(r.id)} className="-mr-2 -mt-2" />
                </div>
                <p className="mt-1 text-sm font-semibold">{SALARY_SLABS.find((s) => s.id === r.slabId)?.label}</p>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  {r.skills.slice(0, 3).map((s) => <span key={s} className={cx("rounded-full border px-2 py-0.5 text-xs", me.skills.includes(s) ? "border-slate-300 text-slate-700" : "border-slate-200 text-slate-400")}>{s}</span>)}
                  {extra > 0 && <span className="rounded-full border border-slate-200 px-2 py-0.5 text-xs text-slate-500">+{extra}</span>}
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className={cx("rounded-full px-2 py-0.5 text-xs font-bold", matchTone(score))}>{score}% match</span>
                  {app ? <span className="flex items-center gap-1 text-xs font-semibold">Applied · <StagePill stage={app.stage} /></span> : <PostedAgo date={r.createdAt} />}
                </div>
              </div>
            </Link>
          );
        })}
      </div>
      {jobs.length === 0 && (
        <Card className="text-center text-slate-500">
          {view === "saved" ? "No saved jobs yet. Tap ♡ on a job to keep it here." : "No jobs match this search yet."}
        </Card>
      )}
      <Link href="/govt-jobs" className="lift flex items-center justify-between gap-3 rounded-3xl bg-slate-900 p-5 text-white">
        <span><b className="block text-lg">Government jobs</b><span className="text-sm text-slate-300">Sarkari naukri notices with last dates and official apply links</span></span>
        <span className="shrink-0 rounded-full bg-amber-400 px-4 py-2 text-sm font-semibold text-slate-950">See all →</span>
      </Link>
      <OutsideJobs city={city} />
    </div>
  );
}

/** A filter chip (select or button). Dark when a filter is on. */
const chip = (on: boolean) => cx("min-h-11 shrink-0 md:min-h-9 !rounded-full border !px-4 text-sm font-semibold", on ? "!border-slate-900 !bg-slate-900 text-white" : "border-slate-300 bg-white text-slate-700");
