"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { SALARY_SLABS } from "@/lib/config";
import { Button, Card, PostedAgo, cx } from "@/components/ui";
import { StagePill } from "@/components/HiringRoom";
import { CompanyLogo, SaveHeart, matchScore, matchTone } from "@/components/JobBits";

const LEVEL: Record<string, string> = { Any: "Any level", Starting: "Starting level", Mid: "Mid level", Top: "Top level" };

export default function JobPage() {
  const { id } = useParams<{ id: string }>();
  const { ready, db, me, updateCandidate, applyToJob } = useStore();
  const router = useRouter();
  const [copied, setCopied] = useState(false);

  const r = db.requirements.find((x) => x.id === id && db.companies.find((c) => c.id === x.companyId)?.approved);
  const similar = useMemo(() => {
    if (!r) return [];
    return db.requirements
      .filter((x) => x.id !== r.id && db.companies.find((c) => c.id === x.companyId)?.approved)
      .map((x) => ({ x, same: (x.role === r.role ? 3 : 0) + x.skills.filter((s) => r.skills.includes(s)).length + (x.city === r.city ? 1 : 0) }))
      .filter((y) => y.same >= 2)
      .sort((a, b) => b.same - a.same)
      .slice(0, 4)
      .map((y) => y.x);
  }, [db, r]);

  if (!ready || !me) return null;
  if (!r) return <Card className="text-center text-slate-500">This job is no longer open. <Link href="/jobs" className="font-semibold text-slate-900 underline">See all jobs</Link></Card>;

  const saved = (me.savedJobs ?? []).includes(r.id);
  const toggleSave = () => updateCandidate(me.id, { savedJobs: saved ? (me.savedJobs ?? []).filter((x) => x !== r.id) : [...(me.savedJobs ?? []), r.id] });
  const app = db.hirings.find((h) => h.candidateId === me.id && h.companyId === r.companyId);
  const score = matchScore(r, me);
  const have = r.skills.filter((s) => me.skills.includes(s));
  const missing = r.skills.filter((s) => !me.skills.includes(s));
  const salary = SALARY_SLABS.find((s) => s.id === r.slabId)?.label;
  const share = async () => {
    const url = window.location.href;
    const text = `${r.role} at ${r.company}, ${r.city}`;
    try {
      if (navigator.share) await navigator.share({ title: text, text, url });
      else { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    } catch { /* closed the share sheet */ }
  };
  const apply = () => { const hid = applyToJob(r.id); if (hid) router.push(`/candidate/hiring/${hid}`); };

  const actions = (
    <>
      <a href="#similar" className="press flex min-h-12 flex-1 items-center justify-center rounded-full bg-white px-4 text-sm font-semibold ring-1 ring-slate-300 [--press:#cbd5e1]">Similar jobs</a>
      {app ? (
        <Link href={`/candidate/hiring/${app.id}`} className="press flex min-h-12 flex-[1.4] items-center justify-center gap-2 rounded-full bg-slate-900 px-4 text-sm font-semibold text-white [--press:#020617]">My application →</Link>
      ) : (
        <Button variant="gold" onClick={apply} className="min-h-12 flex-[1.4]">Apply with my resume</Button>
      )}
    </>
  );

  return (
    <div className="pb-28 md:pb-0">
      <nav aria-label="Breadcrumb" className="mb-3 truncate text-sm text-slate-500">
        <Link href="/jobs" className="hover:text-slate-900">Jobs</Link> › <span className="text-slate-900">{r.role}</span>
      </nav>

      <div className="grid gap-5 md:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-5">
          <Card>
            <div className="flex items-start justify-between gap-3">
              <CompanyLogo name={r.company} size="lg" />
              <div className="flex items-center gap-1">
                <SaveHeart on={saved} onToggle={toggleSave} />
                <button onClick={share} aria-label="Share job" title="Share job" className="flex h-10 w-10 items-center justify-center rounded-full text-lg text-slate-500 hover:bg-slate-100">⤴</button>
              </div>
            </div>
            {copied && <p className="mt-2 text-right text-xs font-semibold text-emerald-700">Link copied</p>}
            <p className="mt-3 text-sm font-semibold text-slate-500">{r.company} <span className="text-emerald-600">✓ Verified company</span></p>
            <h1 className="text-2xl font-bold">{r.role}</h1>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-500">{r.city} · {r.openings} opening{r.openings > 1 ? "s" : ""} <PostedAgo date={r.createdAt} /></p>
            {salary && <p className="mt-3 text-xl font-semibold">{salary}</p>}
          </Card>

          {/* Free "how you compare" box (iimjobs charges for this). */}
          <Card className="border-sky-100 bg-sky-50/60">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-bold">How you match this job</h2>
              <span className={cx("rounded-full px-3 py-1 text-sm font-bold", matchTone(score))}>{score}% match</span>
            </div>
            <p className="mt-1 text-sm text-slate-600">You have {have.length} of the {r.skills.length} skills this company asked for.</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {have.map((s) => <span key={s} className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">✓ {s}</span>)}
              {missing.map((s) => <span key={s} className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-slate-500 ring-1 ring-slate-200">✗ {s}</span>)}
            </div>
            {missing.length > 0 && <p className="mt-3 text-sm">Missing a skill? <Link href="/learn" className="font-semibold underline">Take a short course</Link></p>}
          </Card>

          <Card>
            <h2 className="font-bold">Job details</h2>
            <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
              <Detail k="Level" v={LEVEL[r.tier] ?? r.tier} />
              <Detail k="Openings" v={String(r.openings)} />
              <Detail k="Joining" v={r.urgency} />
              <Detail k="City" v={r.city} />
            </dl>
            {r.details && (<>
              <h3 className="mt-4 text-sm font-semibold text-slate-500">About the job</h3>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">{r.details.split("\n").filter(Boolean).map((d, i) => <li key={i}>{d}</li>)}</ul>
            </>)}
            <h3 className="mt-4 text-sm font-semibold text-slate-500">Skills needed</h3>
            <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm">{r.skills.map((s) => <li key={s}>{s}</li>)}</ul>
            <p className="mt-4 rounded-2xl bg-slate-50 p-3 text-xs text-slate-500">Your phone and email stay private. The company sees them only after it accepts your application.</p>
          </Card>
        </div>

        <aside className="hidden md:block">
          <div className="sticky top-24 space-y-3">
            <Card className="space-y-3">
              {app ? <p className="flex items-center gap-2 text-sm font-semibold">Applied · <StagePill stage={app.stage} /></p> : <p className="text-sm text-slate-500">Apply in one tap with your resume link.</p>}
              <div className="flex flex-col gap-2">{actions}</div>
            </Card>
          </div>
        </aside>
      </div>

      <section id="similar" className="mt-8 scroll-mt-24">
        <h2 className="mb-3 text-lg font-bold">Similar jobs</h2>
        {similar.length === 0 ? <p className="text-sm text-slate-500">No similar jobs right now. <Link href="/jobs" className="font-semibold underline">See all jobs</Link></p> : (
          <div className="grid gap-3 md:grid-cols-2">
            {similar.map((x) => (
              <Link key={x.id} href={`/jobs/${x.id}`} className="lift flex min-w-0 items-center gap-3 rounded-3xl border border-slate-200 bg-white p-4">
                <CompanyLogo name={x.company} />
                <div className="min-w-0">
                  <p className="truncate font-bold">{x.role}</p>
                  <p className="truncate text-sm text-slate-500">{x.company} · {x.city}</p>
                  <p className="text-sm font-semibold">{SALARY_SLABS.find((s) => s.id === x.slabId)?.label}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Phone: Apply stays on screen, just above the bottom menu. */}
      <div className="fixed inset-x-0 bottom-[calc(3.5rem+1px+env(safe-area-inset-bottom))] z-30 flex gap-3 border-t border-slate-200 bg-white/95 p-3 backdrop-blur md:hidden">{actions}</div>
    </div>
  );
}

function Detail({ k, v }: { k: string; v: string }) {
  return <div className="rounded-2xl bg-slate-50 p-3"><dt className="text-xs text-slate-500">{k}</dt><dd className="font-semibold">{v}</dd></div>;
}
