"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { SALARY_SLABS, BRAND } from "@/lib/config";
import { Button, Card, PageHeader, PostedAgo, SkillTag, cx } from "@/components/ui";
import { StagePill } from "@/components/HiringRoom";

export default function Jobs() {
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
      <PageHeader eyebrow="For accountants" title="Jobs for you" sub={`Jobs from verified companies. Apply with your ${BRAND} resume in one tap; your phone and email stay private until the company accepts.`} />
      <Card className="flex flex-wrap items-end gap-4">
        <label className="text-sm">City
          <select value={city} onChange={(e) => setCity(e.target.value)} className="mt-1 block"><option value="">All cities</option>{cities.map((c) => <option key={c}>{c}</option>)}</select>
        </label>
        <label className="text-sm">Salary
          <select value={slab} onChange={(e) => setSlab(e.target.value)} className="mt-1 block"><option value="">Any salary</option>{SALARY_SLABS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select>
        </label>
        <label className="flex items-center gap-2 pb-2 text-sm"><input type="checkbox" checked={onlyMatch} onChange={(e) => setOnlyMatch(e.target.checked)} /> Only strong skill matches</label>
        <p className="ml-auto pb-2 text-sm text-slate-500">{jobs.length} job{jobs.length === 1 ? "" : "s"}</p>
      </Card>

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
    </div>
  );
}
