"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { SALARY_SLABS, BRAND } from "@/lib/config";
import { Card, PageHeader, SkillTag, actionClass, cx } from "@/components/ui";
import { JobCard } from "@/components/JobCard";
import { StagePill } from "@/components/HiringRoom";
import { OutsideJobs } from "@/components/OutsideJobs";

export function JobsBrowser() {
  const { ready, db, me, sendApplication } = useStore();
  const [city, setCity] = useState("");
  const [slab, setSlab] = useState("");
  const [onlyMatch, setOnlyMatch] = useState(false);
  const [sending, setSending] = useState("");
  const [justApplied, setJustApplied] = useState<string[]>([]);
  const apply = async (id: string) => {
    setSending(id);
    if (await sendApplication(id)) setJustApplied((x) => [...x, id]);
    setSending("");
  };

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
    <div className="space-y-8">
      <PageHeader eyebrow="For job seekers" title="Jobs for you" sub={`Accounts and finance jobs in Delhi NCR from verified companies. Apply with your ${BRAND} resume in one tap; your phone and email stay private until the company accepts.`} />
      {/* Filters: one swipeable row of chips */}
      <div className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        <select aria-label="City" value={city} onChange={(e) => setCity(e.target.value)} className={chip(!!city)}><option value="">All cities</option>{cities.map((c) => <option key={c}>{c}</option>)}</select>
        <select aria-label="Salary" value={slab} onChange={(e) => setSlab(e.target.value)} className={cx(chip(!!slab), "max-w-44")}><option value="">Any salary</option>{SALARY_SLABS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select>
        <button onClick={() => setOnlyMatch(!onlyMatch)} className={chip(onlyMatch)} aria-pressed={onlyMatch}>{onlyMatch ? "✓ " : ""}Strong matches</button>
        <p className="t-small ml-auto shrink-0 pl-2 text-slate-600">{jobs.length} job{jobs.length === 1 ? "" : "s"}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {jobs.map(({ r, score, app }) => {
          const fresh = justApplied.includes(r.id);
          return (
            <JobCard
              key={r.id} title={r.role} place={r.city} postedAt={r.createdAt} salary={SALARY_SLABS.find((s) => s.id === r.slabId)?.label}
              company={<>{r.company} <span className="text-emerald-700" title="Verified company">✓</span></>}
              corner={<span className={cx("t-label shrink-0 whitespace-nowrap rounded-full px-2 py-1 font-semibold", score >= 80 ? "bg-emerald-100 text-emerald-800" : score >= 50 ? "bg-slate-200 text-navy" : "bg-slate-100 text-slate-600")}>{score}% match</span>}
              note={`${r.openings} opening${r.openings > 1 ? "s" : ""} · ${r.urgency}`}
              action={app ? (
                <Link href={`/candidate/hiring/${app.id}`} className={actionClass(fresh ? "done" : "white")}>
                  {fresh ? <span role="status">✓ Applied · See status</span> : <span className="flex items-center gap-2">{app.stage === "Applied" ? "✓ Applied" : <>Applied <StagePill stage={app.stage} /></>}</span>}
                </Link>
              ) : (
                <button onClick={() => apply(r.id)} disabled={!!sending} aria-busy={sending === r.id} className={cx(actionClass("gold"), "disabled:cursor-wait")}>{sending === r.id ? "Sending…" : "Apply with resume"}</button>
              )}
            >
              <div className="flex flex-wrap gap-2">{r.skills.map((s) => <SkillTag key={s} on={me.skills.includes(s)}>{s}</SkillTag>)}</div>
              {r.details && (
                <ul className="t-small list-disc space-y-1 pl-6 text-slate-600">
                  {r.details.split("\n").slice(0, 5).map((d, i) => <li key={i}>{d}</li>)}
                </ul>
              )}
            </JobCard>
          );
        })}
      </div>
      {jobs.length === 0 && <Card className="text-center text-slate-500">No jobs match these filters yet.</Card>}
      <Link href="/govt-jobs" className="flex items-center justify-between gap-4 rounded-3xl bg-navy p-4 text-white sm:p-6">
        <span><b className="t-card block">Government jobs</b><span className="t-small mt-1 block text-slate-300">Sarkari naukri notices with last dates and official apply links</span></span>
        <span className={actionClass("white")}>See all →</span>
      </Link>
      <OutsideJobs city={city} />
    </div>
  );
}

/** A filter chip (select or button). Dark when a filter is on. */
const chip = (on: boolean) => cx("min-h-11 shrink-0 md:min-h-9 !rounded-full border !px-4 text-sm font-semibold", on ? "!border-navy !bg-navy text-white" : "border-slate-300 bg-white text-slate-700");
