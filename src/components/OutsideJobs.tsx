"use client";
import { useEffect, useMemo, useState } from "react";
import { SOURCE_NAME, type OutsideJob } from "@/lib/outsideJobs";
import { JobCard } from "./JobCard";
import { Card, actionClass } from "./ui";

type Job = Omit<OutsideJob, "url">;
const PAGE = 20;

/** Jobs on other websites: picked from company career pages, plus Adzuna / Jooble when the owner switches them on. Apply opens the job there. Hidden when there are none.
 *  Pass q when the page has its own search box; otherwise this list shows one. */
export function OutsideJobs({ city, q: pageQ, initial = null }: { city: string; q?: string; initial?: Job[] | null }) {
  const [jobs, setJobs] = useState<Job[] | null>(initial);
  const [ownQ, setQ] = useState("");
  const q = pageQ ?? ownQ;
  const [shown, setShown] = useState(PAGE);
  const [opened, setOpened] = useState<string[]>([]);
  useEffect(() => {
    let live = true;
    fetch("/api/outside-jobs", { cache: "no-store" }).then((r) => r.json()).then((d: { jobs?: Job[] }) => { if (live) setJobs(d.jobs ?? []); }).catch(() => live && setJobs([]));
    return () => { live = false; };
  }, []);
  const list = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return (jobs ?? [])
      .filter((j) => !city || j.city.toLowerCase().includes(city.toLowerCase()))
      .filter((j) => words.every((w) => `${j.title} ${j.company} ${j.city} ${j.snippet}`.toLowerCase().includes(w)));
  }, [jobs, city, q]);
  if (!jobs?.length) return null;
  const sources = [...new Set(jobs.map((j) => j.source))];

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="t-heading">Jobs on other websites</h2>
          <p className="t-small mt-1 text-slate-600">Apply opens the job on the company&apos;s or job site&apos;s own page. Your resume here isn&apos;t sent.</p>
        </div>
        {pageQ === undefined && <input aria-label="Search outside jobs" placeholder="Search role, company, city" value={q} onChange={(e) => { setQ(e.target.value); setShown(PAGE); }} className="h-12 w-full sm:h-10 sm:w-64" />}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {list.slice(0, shown).map((j) => (
          <JobCard
            key={j.id} title={j.title} company={j.company || "Company not named"} place={j.city || "India"} postedAt={j.postedAt} salary={j.salary}
            note={j.source === "company" ? "On company website" : `via ${SOURCE_NAME[j.source]}`}
            action={
              // "Opened", not "Applied": we can't know what happened on the other site.
              <a href={`/api/outside-jobs/go/${encodeURIComponent(j.id)}`} target="_blank" rel="noopener nofollow" onClick={() => setOpened((o) => [...o, j.id])} className={actionClass(opened.includes(j.id) ? "done" : "navy")}>
                {opened.includes(j.id) ? "✓ Opened" : "Apply on site ↗"}
              </a>
            }
          >
            {j.snippet && <p className="t-small line-clamp-3 text-slate-600">{j.snippet}</p>}
          </JobCard>
        ))}
      </div>
      {list.length === 0 && <Card className="t-small text-center text-slate-600">No jobs match this search.</Card>}
      {list.length > shown && (
        <div className="text-center"><button className={actionClass("white", "page")} onClick={() => setShown(shown + PAGE)}>Show more ({list.length - shown} left)</button></div>
      )}
      <p className="t-label text-center text-slate-500">
        {sources.includes("adzuna") && <a href="https://www.adzuna.in" target="_blank" rel="noopener" className="underline">Jobs by Adzuna</a>}
        {sources.length > 1 && " · "}
        {sources.includes("jooble") && <a href="https://in.jooble.org" target="_blank" rel="noopener" className="underline">Jobs by Jooble</a>}
      </p>
    </section>
  );
}
