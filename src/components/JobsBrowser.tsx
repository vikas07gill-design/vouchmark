"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { SALARY_SLABS, BRAND } from "@/lib/config";
import { Button, Card, PageHeader, PostedAgo, SkillTag, cx } from "@/components/ui";
import { StagePill } from "@/components/HiringRoom";
import { OutsideJobs } from "@/components/OutsideJobs";

export function JobsBrowser() {
  const { ready, db, me, applyToJob } = useStore();
  const router = useRouter();
  const [city, setCity] = useState("");
  const [slab, setSlab] = useState("");
  const [onlyMatch, setOnlyMatch] = useState(false);

  const jobs = useMemo(() => {
    if (!me) return [];
    return db.requirements
      .filter((r) => db.companies.find((c) => c.id === r.companyId)?.approved)
      .map((r) => {
        const hit = r.skills.filter((s) => me.skills.includes(s)).length;
        const score = Math.round((hit / Math.max(1, r.skills.length)) * 100);
        return { r, score, app: db.hirings.find((h) => h.candidateId === me.id && h.companyId === r.companyId) };
      })
      .filter((x) => !city || x.r.city === city)
      .filter((x) => !slab || x.r.slabId === slab)
      .filter((x) => !onlyMatch || x.score >= 60)
      .sort((a, b) => b.score - a.score);
  }, [db, me, city, slab, onlyMatch]);

  if (!ready || !me) return null;
  const cities = [...new Set(db.requirements.map((r) => r.city))].sort();

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="For job seekers" title="Jobs for you" sub={`Accounts and finance jobs in Delhi NCR from verified companies. Apply with your ${BRAND} resume in one tap; your phone and email stay private until the company accepts.`} />
      {/* Filters: one swipeable row of chips */}
      <div className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        <select aria-label="City" value={city} onChange={(e) => setCity(e.target.value)} className={chip(!!city)}><option value="">All cities</option>{cities.map((c) => <option key={c}>{c}</option>)}</select>
        <select aria-label="Salary" value={slab} onChange={(e) => setSlab(e.target.value)} className={cx(chip(!!slab), "max-w-44")}><option value="">Any salary</option>{SALARY_SLABS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select>
        <button onClick={() => setOnlyMatch(!onlyMatch)} className={chip(onlyMatch)} aria-pressed={onlyMatch}>{onlyMatch ? "✓ " : ""}Strong matches</button>
        <p className="ml-auto shrink-0 pl-2 text-sm text-slate-500">{jobs.length} job{jobs.length === 1 ? "" : "s"}</p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {jobs.map(({ r, score, app }) => {
          const co = db.companies.find((c) => c.id === r.companyId);
          return (
            <Card key={r.id} className="flex flex-col gap-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-500">{r.company} <span className="text-emerald-600" title="Verified company">✓</span></p>
                  <h2 className="text-xl font-bold">{r.role}</h2>
                  <p className="text-sm text-slate-500">{r.city} · {r.openings} opening{r.openings > 1 ? "s" : ""}</p>
                  <PostedAgo date={r.createdAt} className="mt-1.5" />
                </div>
                <span className={cx("rounded-full px-3 py-1 text-sm font-bold", score >= 80 ? "bg-emerald-100 text-emerald-800" : score >= 50 ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-600")}>{score}% match</span>
              </div>
              <p className="text-lg font-semibold">{SALARY_SLABS.find((s) => s.id === r.slabId)?.label}</p>
              <div className="flex flex-wrap gap-1.5">{r.skills.map((s) => <SkillTag key={s} on={me.skills.includes(s)}>{s}</SkillTag>)}</div>
              {r.details && (
                <ul className="list-disc space-y-1 pl-5 text-sm text-slate-600">
                  {r.details.split("\n").slice(0, 5).map((d, i) => <li key={i}>{d}</li>)}
                </ul>
              )}
              <div className="mt-auto flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <span className="text-xs text-slate-500">{r.urgency}{co ? ` · ${co.city}` : ""}</span>
                {app ? (
                  <Link href={`/candidate/hiring/${app.id}`} className="flex items-center gap-2 text-sm font-semibold">Applied · <StagePill stage={app.stage} /> →</Link>
                ) : (
                  <Button variant="gold" onClick={() => { const id = applyToJob(r.id); if (id) router.push(`/candidate/hiring/${id}`); }}>Apply with my resume</Button>
                )}
              </div>
            </Card>
          );
        })}
      </div>
      {jobs.length === 0 && <Card className="text-center text-slate-500">No jobs match these filters yet.</Card>}
      <Link href="/govt-jobs" className="flex items-center justify-between gap-3 rounded-3xl bg-slate-900 p-5 text-white">
        <span><b className="block text-lg">Government jobs</b><span className="text-sm text-slate-300">Sarkari naukri notices with last dates and official apply links</span></span>
        <span className="shrink-0 rounded-full bg-amber-400 px-4 py-2 text-sm font-semibold text-slate-950">See all →</span>
      </Link>
      <OutsideJobs city={city} />
    </div>
  );
}

/** A filter chip (select or button). Dark when a filter is on. */
const chip = (on: boolean) => cx("min-h-11 shrink-0 md:min-h-9 !rounded-full border !px-4 text-sm font-semibold", on ? "!border-slate-900 !bg-slate-900 text-white" : "border-slate-300 bg-white text-slate-700");
