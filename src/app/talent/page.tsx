"use client";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { toPublic } from "@/lib/privacy";
import { BADGE_TIERS, type BadgeTier, type Skill } from "@/lib/types";
import Link from "next/link";
import { BROWSE_FEE, SALARY_SLABS, UNLOCK_FEE_UNVERIFIED, UNLOCK_FEE_VERIFIED, FREE_NOW } from "@/lib/config";
import { inr } from "@/lib/format";
import { CandidateCard } from "@/components/CandidateCard";
import { Card, PageHeader, cx } from "@/components/ui";
import { ROLE_GROUPS, roleGroupOf } from "@/lib/roles";
import { OPEN_FIELDS, roleOpen } from "@/lib/focus";


export default function TalentPage() {
  const { db, toggleShortlist, requestVerification, isUnlocked, myShortlist, role, companyAccess } = useStore();
  const [view, setView] = useState<"tested" | "all">("tested");
  const [tiers, setTiers] = useState<BadgeTier[]>([]);
  const [slab, setSlab] = useState<string>("");
  const [skills, setSkills] = useState<Skill[]>([]);
  const [city, setCity] = useState("");
  const [field, setField] = useState(OPEN_FIELDS[0]);
  const [requested, setRequested] = useState<string[]>([]);
  const [showFilters, setShowFilters] = useState(false);

  const list = useMemo(() => {
    return db.candidates
      .filter((c) => (view === "tested" ? c.status === "Tested" : true))
      .filter((c) => !field || (field === OPEN_FIELDS[0] ? roleOpen(c.role) : roleGroupOf(c.role) === field))
      .filter((c) => !tiers.length || (c.evaluation && tiers.includes(c.evaluation.tier)))
      .filter((c) => {
        if (!slab) return true;
        const s = SALARY_SLABS.find((x) => x.id === slab)!;
        return c.expectedSalary >= s.min && c.expectedSalary <= s.max;
      })
      .filter((c) => skills.every((s) => c.skills.includes(s)))
      .filter((c) => !city || c.city.toLowerCase().includes(city.toLowerCase()))
      .sort((a, b) => Number(b.status === "Tested") - Number(a.status === "Tested"))
      .map((c) => toPublic(c, isUnlocked(c.id)));
  }, [db.candidates, view, tiers, slab, skills, city, field, isUnlocked]);
  // Skill chips: the chosen field's list, else the skills people on the site actually have.
  const caps = useMemo(() => {
    const g = ROLE_GROUPS.find((x) => x.label === field);
    if (g) return g.skills;
    const count = new Map<string, number>();
    db.candidates.forEach((c) => c.skills.forEach((s) => count.set(s, (count.get(s) ?? 0) + 1)));
    return [...count.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([s]) => s);
  }, [field, db.candidates]);

  const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const testedCount = db.candidates.filter((c) => c.status === "Tested").length;
  const activeFilters = tiers.length + skills.length + (slab ? 1 : 0) + (city ? 1 : 0) + (field !== OPEN_FIELDS[0] ? 1 : 0);

  return (
    <div>
      <PageHeader eyebrow="Accounts and finance" title="Find tested accountants"
        sub={`Verified profiles show a badge, the market salary standard and evaluator notes. Unverified profiles show self-declared skills. Mobile and email stay hidden until you unlock${FREE_NOW ? ", which is free right now. Each unlock stays open for 30 days." : `: ${inr(UNLOCK_FEE_VERIFIED)} verified, ${inr(UNLOCK_FEE_UNVERIFIED)} unverified, open for 30 days.`}`} />
      {role === "company" && companyAccess !== "active" && (
        <Card className="mb-6 flex flex-wrap items-center justify-between gap-3 border-amber-300 bg-amber-50">
          <p className="text-sm text-amber-900">
            {companyAccess === "pending"
              ? <>Your company is awaiting approval. Once approved, {FREE_NOW ? "you can see all profiles for free." : <>start the <b>{inr(BROWSE_FEE)}/month browsing plan</b> to see all profiles.</>}</>
              : <>Start the <b>{inr(BROWSE_FEE)}/month browsing plan</b> to see all verified and unverified profiles. Below are only people already in your shortlist or hiring board.</>}
          </p>
          {companyAccess !== "pending" && <Link href="/employer/billing-and-unlocks" className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white">Start plan</Link>}
        </Card>
      )}
      {/* Phone: one row with Verified/All and a Filters button that opens the filter list */}
      <div className="-mx-4 mb-4 flex items-center gap-2 overflow-x-auto px-4 lg:hidden">
        {(["tested", "all"] as const).map((v) => (
          <button key={v} onClick={() => setView(v)} className={cx("min-h-11 shrink-0 md:min-h-9 rounded-full border px-4 text-sm font-semibold", view === v ? "border-slate-900 bg-slate-900 text-white" : "border-slate-300 bg-white text-slate-700")}>
            {v === "tested" ? `Verified (${testedCount})` : `All (${db.candidates.length})`}
          </button>
        ))}
        <button onClick={() => setShowFilters(!showFilters)} aria-expanded={showFilters} className={cx("min-h-11 shrink-0 md:min-h-9 rounded-full border px-4 text-sm font-semibold", activeFilters ? "border-orange-500 bg-orange-50 text-orange-700" : "border-slate-300 bg-white text-slate-700")}>
          Filters{activeFilters ? ` (${activeFilters})` : ""} {showFilters ? "▴" : "▾"}
        </button>
      </div>
      <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
        <aside className={cx("space-y-6 rounded-3xl bg-white p-5 ring-1 ring-slate-200 lg:block lg:bg-transparent lg:p-0 lg:ring-0", showFilters ? "block" : "hidden")}>
          <div className="hidden grid-cols-2 rounded-lg bg-slate-200 p-1 text-sm font-semibold lg:grid">
            {(["tested", "all"] as const).map((v) => (
              <button key={v} onClick={() => setView(v)} className={cx("rounded-md py-1.5", view === v ? "bg-white shadow" : "text-slate-600")}>
                {v === "tested" ? `Verified (${testedCount})` : `All (${db.candidates.length})`}
              </button>
            ))}
          </div>
          <Filter title="Field">
            <select className="w-full" value={field} onChange={(e) => { setField(e.target.value); setSkills([]); }}>
              <option value="">All fields</option>
              {ROLE_GROUPS.map((g) => <option key={g.label} value={g.label}>{g.label}</option>)}
            </select>
          </Filter>
          <Filter title="Badge tier">
            {BADGE_TIERS.map((t) => <Check key={t} label={t} on={tiers.includes(t)} onClick={() => setTiers(toggle(tiers, t))} />)}
          </Filter>
          <Filter title="Expected in-hand salary">
            <select className="w-full" value={slab} onChange={(e) => setSlab(e.target.value)}>
              <option value="">Any slab</option>
              {SALARY_SLABS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </Filter>
          <Filter title="Skills">
            {caps.map((s) => <Check key={s} label={s} on={skills.includes(s)} onClick={() => setSkills(toggle(skills, s))} />)}
          </Filter>
          <Filter title="City">
            <input className="w-full" placeholder="e.g. Gurugram" value={city} onChange={(e) => setCity(e.target.value)} />
          </Filter>
        </aside>
        <section>
          <p className="mb-4 text-sm text-slate-500">{list.length} profile{list.length === 1 ? "" : "s"}</p>
          {list.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-slate-500">No profiles match these filters. Try widening them, or switch to “All”.</p>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {list.map((c) => (
                <CandidateCard key={c.id} c={c}
                  shortlisted={myShortlist.some((s) => s.candidateId === c.id)}
                  onShortlist={() => toggleShortlist(c.id)}
                  requested={requested.includes(c.id)}
                  onRequestVerification={() => { requestVerification(c.id); setRequested([...requested, c.id]); }} />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function Filter({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}
function Check({ label, on, onClick }: { label: string; on: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} className={cx("min-h-9 rounded-full px-3 py-1 text-sm ring-1", on ? "bg-slate-900 text-white ring-slate-900" : "bg-white text-slate-700 ring-slate-300 hover:bg-slate-50")}>
      {label}
    </button>
  );
}
