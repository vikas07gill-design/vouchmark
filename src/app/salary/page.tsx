"use client";
import Link from "next/link";
import { RoleOptions } from "@/components/RoleOptions";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { SALARY_SLABS } from "@/lib/config";
import { isFinanceRole, roleGroupOf, roleLevel, skillsForRole } from "@/lib/roles";
import type { Skill } from "@/lib/types";
import { Card, PageHeader, TierBadge, cx } from "@/components/ui";

const EXP = [
  { id: "0-2", label: "0–2 yrs", min: 0, max: 2, base: 0 },
  { id: "2-4", label: "2–4 yrs", min: 2, max: 4, base: 1 },
  { id: "4-7", label: "4–7 yrs", min: 4, max: 7, base: 2 },
  { id: "7+", label: "7+ yrs", min: 7, max: 40, base: 3 },
];
const METROS = ["Mumbai", "Delhi", "Gurugram", "Noida", "Bengaluru", "Pune", "Hyderabad", "Chennai", "Kolkata", "Ahmedabad"];

export default function SalaryGuide() {
  const { db } = useStore();
  const [role, setRole] = useState("Sales Executive");
  const [exp, setExp] = useState("4-7");
  const [metro, setMetro] = useState(true);
  const [skills, setSkills] = useState<Skill[]>([]);
  const finance = isFinanceRole(role);
  const chips = skillsForRole(role);

  const e = EXP.find((x) => x.id === exp)!;
  const level = roleLevel(role);
  // Accounts: GST + TDS + Book Closing together move up one slab. Other jobs: 4 or more of the field's key skills.
  const skillBump = (finance ? ["GST", "TDS", "Book Closing"].every((s) => skills.includes(s)) : skills.filter((s) => chips.includes(s)).length >= 4) ? 1 : 0;
  // Junior and standard roles stay within ₹20k–₹65k; manager and leadership roles reach the higher slabs.
  const top = level <= 2 ? SALARY_SLABS.findIndex((s) => s.id === "s50") : SALARY_SLABS.length - 1;
  const idx = Math.max(0, Math.min(top, e.base + level - 1 + skillBump - (metro ? 0 : 1)));
  const isLast = idx === SALARY_SLABS.length - 1;
  const slab = SALARY_SLABS[idx];

  const peers = useMemo(
    () => db.market.filter((c) => c.status === "Tested" && roleGroupOf(c.role) === roleGroupOf(role) && c.experienceYears >= e.min && c.experienceYears < e.max + (e.id === "7+" ? 1 : 0)),
    [db.market, e, role],
  );
  const tierCounts = (["Starting", "Mid", "Top"] as const).map((t) => [t, db.market.filter((c) => c.evaluation?.tier === t)] as const);

  return (
    <div>
      <PageHeader eyebrow="Salary Guide · All jobs" title="What should you earn in your job?"
        sub="Pick a role, experience and skills to see the market standard salary for that profile in India. For reference only: each job seeker sets their own expected in-hand salary." />
      <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
        <Card className="space-y-6">
          <div>
            <p className="mb-2 text-sm font-semibold text-slate-700">Role</p>
            <select value={role} onChange={(ev) => { setRole(ev.target.value); setSkills([]); }} className="block w-full"><RoleOptions current={role} /></select>
          </div>
          <Choice label="Experience" opts={EXP.map((x) => x.label)} value={e.label} onChange={(l) => setExp(EXP.find((x) => x.label === l)!.id)} />
          <Choice label="City type" opts={["Metro / Tier 1", "Tier 2 / 3"]} value={metro ? "Metro / Tier 1" : "Tier 2 / 3"} onChange={(v) => setMetro(v.startsWith("Metro"))} />
          <div>
            <p className="mb-2 text-sm font-semibold text-slate-700">Hands-on skills</p>
            <div className="flex flex-wrap gap-2">
              {chips.map((s) => (
                <button key={s} onClick={() => setSkills(skills.includes(s) ? skills.filter((x) => x !== s) : [...skills, s])}
                  className={cx("rounded-full px-3 py-1.5 text-sm ring-1", skills.includes(s) ? "bg-slate-900 text-white ring-slate-900" : "bg-white ring-slate-300")}>{s}</button>
              ))}
            </div>
            <p className="mt-2 text-xs text-slate-500">{finance ? "GST + TDS + Book Closing together move a profile up one slab." : "4 or more of these skills move a profile up one slab."}</p>
          </div>
        </Card>

        <div className="space-y-6">
          <div className="rounded-3xl bg-slate-950 p-8 text-white">
            <p className="text-sm text-slate-400">{role} · {e.label} · {metro ? "Metro" : "Tier 2/3"}</p>
            <p className="mt-2 text-4xl font-extrabold text-amber-300">{slab.label.replace(" / month", "")}</p>
            <p className="text-slate-400">per month · market standard (reference)</p>
            <div className="mt-6 flex gap-1.5">
              {SALARY_SLABS.map((s, i) => <div key={s.id} className={cx("h-2 flex-1 rounded-full", i === idx ? "bg-amber-400" : "bg-white/15")} />)}
            </div>
            <div className="mt-1 flex justify-between text-[11px] text-slate-500"><span>₹20k</span><span>₹4L+</span></div>
            <p className="mt-6 text-sm text-slate-300">Annual CTC ≈ <b className="text-white">{isLast ? `₹${(slab.min * 12) / 100000}+ lakh` : `₹${((slab.min * 12) / 100000).toFixed(1)}–${((slab.max * 12) / 100000).toFixed(1)} lakh`}</b></p>
          </div>
          <Card>
            <div className="flex items-center justify-between">
              <h2 className="font-bold">Tested candidates with {e.label}</h2>
              <Link href="/talent" className="text-sm font-semibold text-amber-700">See all →</Link>
            </div>
            {peers.length === 0 ? <p className="mt-3 text-sm text-slate-500">None tested in this band yet.</p> : (
              <ul className="mt-3 divide-y divide-slate-100">
                {peers.map((p, i) => (
                  <li key={i} className="flex items-center justify-between py-2.5 text-sm">
                    <span>{p.role} · {p.experienceYears} yrs · {p.city}</span>
                    <span className="flex items-center gap-2">{p.evaluation && <TierBadge tier={p.evaluation.tier} />}<b>{SALARY_SLABS.find((s) => s.id === p.evaluation?.slabId)?.label.replace(" / month", "")}</b></span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>

      <div className="mt-10 grid gap-4 sm:grid-cols-3">
        {tierCounts.map(([t, list]) => {
          const avg = list.length ? Math.round(list.reduce((a, c) => { const s = SALARY_SLABS.find((x) => x.id === c.evaluation?.slabId)!; return a + (s.id === "s400" ? s.min : (s.min + s.max) / 2); }, 0) / list.length / 1000) : 0;
          return (
            <Card key={t}>
              <TierBadge tier={t} />
              <p className="mt-3 text-3xl font-extrabold">{avg ? `₹${avg}k` : "—"}</p>
              <p className="text-sm text-slate-500">average mid-slab · {list.length} tested</p>
            </Card>
          );
        })}
      </div>
      <p className="mt-4 text-xs text-slate-400">Demo figures from sample data. Metro list: {METROS.join(", ")}.</p>
    </div>
  );
}

function Choice({ label, opts, value, onChange }: { label: string; opts: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <p className="mb-2 text-sm font-semibold text-slate-700">{label}</p>
      <div className="flex flex-wrap gap-2">
        {opts.map((o) => (
          <button key={o} onClick={() => onChange(o)} className={cx("rounded-full px-3.5 py-1.5 text-sm ring-1", value === o ? "bg-amber-400 font-semibold ring-amber-500" : "bg-white ring-slate-300 hover:bg-slate-50")}>{o}</button>
        ))}
      </div>
    </div>
  );
}
