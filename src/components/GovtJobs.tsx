"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { fmtDate } from "@/lib/format";
import { ALL_INDIA, GOVT_CATEGORIES, STATUS_LABEL, daysLeft, govtSlug, govtStatus, type GovtJob, type GovtStatus } from "@/lib/govtJobs";
import { Card, cx } from "./ui";

const PAGE = 20;

/** Status pill: green open, amber closing soon (with days left), blue starts soon, grey closed. */
export function GovtStatusPill({ j, className }: { j: GovtJob; className?: string }) {
  const st = govtStatus(j);
  const left = daysLeft(j.lastDate);
  const tone: Record<GovtStatus, string> = { open: "bg-emerald-100 text-emerald-800", closing: "bg-amber-100 text-amber-900", upcoming: "bg-sky-100 text-sky-800", closed: "bg-slate-200 text-slate-600" };
  const text = st === "closing" ? (left === 0 ? "Last day today" : `${left} day${left === 1 ? "" : "s"} left`) : st === "upcoming" ? `Starts ${fmtDate(j.startDate)}` : STATUS_LABEL[st];
  return <span className={cx("inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold", tone[st], className)}>{text}</span>;
}

/** The public Govt Jobs list with search and filters. */
export function GovtJobsList({ jobs }: { jobs: GovtJob[] }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [state, setState] = useState("");
  const [acc, setAcc] = useState(false);
  const [closed, setClosed] = useState(false);
  const [shown, setShown] = useState(PAGE);

  const cats = GOVT_CATEGORIES.filter((c) => jobs.some((j) => j.category === c));
  const states = [...new Set(jobs.map((j) => j.state))].filter((s) => s !== ALL_INDIA).sort();
  const closedCount = jobs.filter((j) => govtStatus(j) === "closed").length;

  const list = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return jobs
      .filter((j) => closed || govtStatus(j) !== "closed")
      .filter((j) => !cat || j.category === cat)
      // A state filter also keeps All India notices: anyone in that state can apply.
      .filter((j) => !state || j.state === state || j.state === ALL_INDIA)
      .filter((j) => !acc || j.forAccountants)
      .filter((j) => words.every((w) => `${j.title} ${j.org} ${j.qualification} ${j.category} ${j.state}`.toLowerCase().includes(w)));
  }, [jobs, q, cat, state, acc, closed]);
  const reset = () => setShown(PAGE);

  return (
    <div className="space-y-5">
      <input aria-label="Search government jobs" placeholder="Search post, department, qualification…" value={q} onChange={(e) => { setQ(e.target.value); reset(); }} className="w-full" />
      <div className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        <button onClick={() => { setAcc(!acc); reset(); }} className={chip(acc)} aria-pressed={acc}>{acc ? "✓ " : ""}Good for accountants</button>
        <select aria-label="Category" value={cat} onChange={(e) => { setCat(e.target.value); reset(); }} className={chip(!!cat)}><option value="">All categories</option>{cats.map((c) => <option key={c}>{c}</option>)}</select>
        <select aria-label="State" value={state} onChange={(e) => { setState(e.target.value); reset(); }} className={cx(chip(!!state), "max-w-48")}><option value="">All states</option>{states.map((s) => <option key={s}>{s}</option>)}</select>
        {closedCount > 0 && <button onClick={() => { setClosed(!closed); reset(); }} className={chip(closed)} aria-pressed={closed}>{closed ? "✓ " : ""}Show closed ({closedCount})</button>}
        <p className="ml-auto shrink-0 pl-2 text-sm text-slate-500">{list.length} notice{list.length === 1 ? "" : "s"}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {list.slice(0, shown).map((j) => {
          const st = govtStatus(j);
          return (
            <Card key={j.id} className={cx("lift flex flex-col gap-3", st === "closed" && "opacity-70")}>
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-semibold text-slate-500">{j.org}</p>
                <GovtStatusPill j={j} />
              </div>
              <Link href={`/govt-jobs/${govtSlug(j)}`} className="text-lg font-bold leading-snug hover:underline">{j.title}</Link>
              <div className="flex flex-wrap gap-1.5 text-xs font-semibold">
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-slate-700">{j.category}</span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-slate-700">{j.state}</span>
                {j.posts > 0 && <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-slate-700">{j.posts.toLocaleString("en-IN")} posts</span>}
                {j.forAccountants && <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-amber-900">Good for accountants</span>}
              </div>
              {j.qualification && <p className="line-clamp-2 text-sm text-slate-600"><b className="text-slate-800">Qualification:</b> {j.qualification}</p>}
              <p className="text-sm"><b>Last date:</b> {fmtDate(j.lastDate)}</p>
              <div className="mt-auto flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
                <Link href={`/govt-jobs/${govtSlug(j)}`} className="text-sm font-semibold text-amber-700">Full details →</Link>
                {st !== "closed" && <a href={j.applyUrl} target="_blank" rel="noopener nofollow" className="press rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white">Apply on official site ↗</a>}
              </div>
            </Card>
          );
        })}
      </div>
      {list.length === 0 && <Card className="text-center text-sm text-slate-500">{jobs.length ? "No notices match these filters." : "No government job notices yet. Check back soon."}</Card>}
      {list.length > shown && (
        <div className="text-center"><button className="press rounded-full border border-slate-300 bg-white px-5 py-2 text-sm font-semibold" onClick={() => setShown(shown + PAGE)}>Show more ({list.length - shown} left)</button></div>
      )}
      <p className="text-center text-xs text-slate-500">Always check the official notification before applying. We are not a government website, and we never charge for government job forms.</p>
    </div>
  );
}

const chip = (on: boolean) => cx("min-h-11 shrink-0 md:min-h-9 !rounded-full border !px-4 text-sm font-semibold", on ? "!border-slate-900 !bg-slate-900 text-white" : "border-slate-300 bg-white text-slate-700");
