"use client";
import { useEffect, useMemo, useState } from "react";
import { SOURCE_NAME, type OutsideJob } from "@/lib/outsideJobs";
import { Card, PostedAgo, cx } from "./ui";

type Job = Omit<OutsideJob, "url">;
const PAGE = 20;

/** Jobs from other job sites (Adzuna, Jooble). Apply opens the job on that site. Hidden until the owner switches it on. */
export function OutsideJobs({ city }: { city: string }) {
  const [jobs, setJobs] = useState<Job[] | null>(null);
  const [q, setQ] = useState("");
  const [shown, setShown] = useState(PAGE);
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
    <section className="space-y-4 border-t border-slate-200 pt-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">More jobs from other sites</h2>
          <p className="text-sm text-slate-500">These jobs are on other job sites. Apply opens the job there; your resume here isn&apos;t sent.</p>
        </div>
        <input aria-label="Search outside jobs" placeholder="Search role, company, city" value={q} onChange={(e) => { setQ(e.target.value); setShown(PAGE); }} className="w-full sm:w-64" />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {list.slice(0, shown).map((j) => (
          <Card key={j.id} className="flex flex-col gap-2">
            <p className="text-sm font-semibold text-slate-500">{j.company || "Company not named"}</p>
            <h3 className="text-lg font-bold leading-snug">{j.title}</h3>
            <p className="text-sm text-slate-500">{j.city || "India"}</p>
            {j.postedAt && <PostedAgo date={j.postedAt} />}
            {j.salary && <p className="font-semibold">{j.salary}</p>}
            {j.snippet && <p className="line-clamp-3 text-sm text-slate-600">{j.snippet}</p>}
            <div className="mt-auto flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
              {j.source === "adzuna" ? (
                // Adzuna's terms: every ad carries its name, linked, at least 116 x 23 px.
                <a href="https://www.adzuna.in" target="_blank" rel="noopener" className="inline-flex min-h-6 min-w-[116px] items-center whitespace-nowrap text-base font-semibold text-slate-600 underline underline-offset-4">Jobs by Adzuna</a>
              ) : (
                <span className="text-xs text-slate-500">via {SOURCE_NAME[j.source]}</span>
              )}
              <a href={`/api/outside-jobs/go/${encodeURIComponent(j.id)}`} target="_blank" rel="noopener nofollow" className={cx("rounded-full bg-brand px-4 py-2 text-sm font-semibold text-navy hover:bg-brand-dark")}>Apply on site ↗</a>
            </div>
          </Card>
        ))}
      </div>
      {list.length === 0 && <Card className="text-center text-sm text-slate-500">No outside jobs match this search.</Card>}
      {list.length > shown && (
        <div className="text-center"><button className="rounded-full border border-slate-300 bg-white px-5 py-2 text-sm font-semibold" onClick={() => setShown(shown + PAGE)}>Show more ({list.length - shown} left)</button></div>
      )}
      <p className="text-center text-xs text-slate-400">
        {sources.includes("adzuna") && <a href="https://www.adzuna.in" target="_blank" rel="noopener" className="underline">Jobs by Adzuna</a>}
        {sources.length > 1 && " · "}
        {sources.includes("jooble") && <a href="https://in.jooble.org" target="_blank" rel="noopener" className="underline">Jobs by Jooble</a>}
      </p>
    </section>
  );
}
