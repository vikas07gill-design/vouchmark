"use client";
import Link from "next/link";
import { RoleOptions } from "@/components/RoleOptions";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { toPublic } from "@/lib/privacy";
import { BROWSE_FEE, JOB_LIVE_DAYS, SALARY_SLABS, FREE_NOW } from "@/lib/config";
import { inr } from "@/lib/format";
import { BADGE_TIERS, type BadgeTier, type Requirement, type Skill } from "@/lib/types";
import { Button, Card, PageHeader, PostedAgo, cx } from "@/components/ui";
import { CandidateCard } from "@/components/CandidateCard";
import { PointsInput } from "@/components/PointsInput";
import { skillsForRole } from "@/lib/roles";
import { NCR_CITIES, OPEN_ROLES, inArea } from "@/lib/focus";
import type { ImportedJob } from "@/lib/jobImport";


/** The NCR city in an imported job ad, or "" when the job is elsewhere. */
const ncrCity = (c: string) => NCR_CITIES.find((x) => x.toLowerCase() === c.trim().toLowerCase()) ?? (/gurgaon/i.test(c) ? "Gurugram" : /greater noida/i.test(c) ? "Greater Noida" : inArea(c) ? NCR_CITIES.find((x) => c.toLowerCase().includes(x.toLowerCase())) ?? "" : "");

export default function PostRequirement() {
  const { db, addRequirement, toggleShortlist, isUnlocked, company, myShortlist, companyAccess } = useStore();
  const [f, setF] = useState({
    company: company?.name ?? "", city: NCR_CITIES.find((c) => c.toLowerCase() === company?.city?.trim().toLowerCase()) ?? "", role: "Accountant", tier: "Any" as BadgeTier | "Any", slabId: "s40",
    skills: [] as Skill[], openings: 1, urgency: "Immediate" as Requirement["urgency"], contactName: company?.contactName ?? "", phone: company?.phone ?? "", details: "",
  });
  const [posted, setPosted] = useState(false);
  const mine = (db.requirements ?? []).filter((r) => r.companyId === company?.id);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF({ ...f, [k]: v });
  const valid = f.company && f.city && f.contactName && /^[+\d\s-]{10,}$/.test(f.phone);

  const matches = useMemo(() => db.candidates
    .filter((c) => c.status === "Tested" && c.evaluation)
    .filter((c) => f.tier === "Any" || c.evaluation!.tier === f.tier)
    .filter((c) => c.expectedSalary <= SALARY_SLABS.find((s) => s.id === f.slabId)!.max)
    .map((c) => ({ c, score: f.skills.filter((s) => c.skills.includes(s)).length }))
    .filter((x) => x.score >= Math.min(2, f.skills.length))
    .sort((a, b) => b.score - a.score)
    .map((x) => toPublic(x.c, isUnlocked(x.c.id))), [db.candidates, f.tier, f.slabId, f.skills, isUnlocked]);

  return (
    <div>
      <PageHeader eyebrow="For employers" title="Post a job for free"
        sub="For accounts and finance jobs in Delhi NCR. Your job goes live for job seekers to apply." />
      <div className="grid gap-8 lg:grid-cols-[1fr_1.2fr]">
        <Card className="min-w-0 space-y-4 self-start">
          {posted ? (
            <div className="space-y-3 py-6 text-center">
              <p className="text-4xl">✓</p>
              <h2 className="text-xl font-bold">Your job is live</h2>
              <p className="text-sm text-slate-600">Job seekers can now see it on their Jobs page and apply. Applications arrive on your hiring board. </p>
              <Button variant="secondary" onClick={() => setPosted(false)}>Post another</Button>
            </div>
          ) : (
            <>
              <ImportBox onFill={(j) => setF((cur) => ({
                ...cur,
                role: OPEN_ROLES.includes(j.role) ? j.role : cur.role, city: ncrCity(j.city) || cur.city, slabId: j.slabId || cur.slabId, openings: j.openings || cur.openings,
                skills: j.skills.length ? j.skills : cur.skills, details: j.details.length ? j.details.join("\n") : cur.details,
              }))} />
              <div className="grid gap-3 sm:grid-cols-2">
                <F label="Company"><input value={f.company} readOnly className="bg-slate-50" /></F>
                <F label="City"><select value={f.city} onChange={(e) => set("city", e.target.value)}><option value="" disabled>Pick a city</option>{NCR_CITIES.map((c) => <option key={c}>{c}</option>)}</select></F>
                <F label="Role"><select value={f.role} onChange={(e) => set("role", e.target.value)}><RoleOptions current={f.role} /></select></F>
                <F label="Openings"><input type="number" min={1} max={20} value={f.openings} onChange={(e) => set("openings", Number(e.target.value))} /></F>
                <F label="Budget (salary slab)"><select value={f.slabId} onChange={(e) => set("slabId", e.target.value)}>{SALARY_SLABS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></F>
                <F label="Minimum badge"><select value={f.tier} onChange={(e) => set("tier", e.target.value as BadgeTier | "Any")}><option>Any</option>{BADGE_TIERS.map((t) => <option key={t}>{t}</option>)}</select></F>
              </div>
              <F label="Must-have skills">
                <div className="flex flex-wrap gap-2">
                  {[...new Set([...skillsForRole(f.role), ...f.skills])].map((s) => (
                    <button key={s} type="button" onClick={() => set("skills", f.skills.includes(s) ? f.skills.filter((x) => x !== s) : [...f.skills, s])}
                      className={cx("rounded-full px-3 py-1 text-sm ring-1", f.skills.includes(s) ? "bg-slate-900 text-white ring-slate-900" : "bg-white ring-slate-300")}>{s}</button>
                  ))}
                </div>
              </F>
              <F label="Duties and requirements (optional)">
                <PointsInput value={f.details} onChange={(v) => set("details", v)} placeholder="e.g. File GSTR-1 and GSTR-3B every month" max={15} />
              </F>
              <F label="How soon?">
                <div className="flex flex-wrap gap-2">
                  {(["Immediate", "Within 30 days", "Exploring"] as const).map((u) => (
                    <button key={u} type="button" onClick={() => set("urgency", u)} className={cx("rounded-full px-3 py-1 text-sm ring-1", f.urgency === u ? "bg-amber-400 font-semibold ring-amber-500" : "bg-white ring-slate-300")}>{u}</button>
                  ))}
                </div>
              </F>
              <div className="grid gap-3 sm:grid-cols-2">
                <F label="Your name"><input value={f.contactName} onChange={(e) => set("contactName", e.target.value)} /></F>
                <F label="Mobile"><input placeholder="+91 98xxx xxxxx" value={f.phone} onChange={(e) => set("phone", e.target.value)} /></F>
              </div>
              <Button className="w-full" disabled={!valid || !companyAccess || companyAccess === "pending"} onClick={() => { addRequirement({ ...f, companyId: company?.id ?? "" }); setPosted(true); setF((cur) => ({ ...cur, details: "" })); }}>Publish job for free</Button>
              <p className="text-center text-xs text-slate-500">{!FREE_NOW && companyAccess === "active" ? "Your post stays up while your plan runs." : `Your post stays up for ${JOB_LIVE_DAYS} days. ${FREE_NOW ? "Opening an applicant's contact is free too." : "You pay only when you unlock an applicant."}`}</p>
            </>
          )}
          {mine.length > 0 && (
            <div className="border-t border-slate-100 pt-4">
              <p className="mb-2 text-xs font-semibold uppercase text-slate-500">Your job posts</p>
              <ul className="space-y-2 text-sm text-slate-600">
                {mine.map((r) => {
                  const apps = db.hirings.filter((h) => h.requirementId === r.id).length;
                  return (
                    <li key={r.id} className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2">
                      <span>{r.openings}× {r.role} · {r.city} · {SALARY_SLABS.find((s) => s.id === r.slabId)?.label} <PostedAgo date={r.createdAt} className="ml-1" /></span>
                      <Link href="/employer/hiring" className="shrink-0 font-semibold text-slate-900 underline">{apps} applicant{apps === 1 ? "" : "s"}</Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </Card>

        {companyAccess !== "active" ? (
          <Card className="self-start">
            <h2 className="text-lg font-bold">Want to search candidates yourself?</h2>
            <p className="mt-2 text-sm text-slate-600">{FREE_NOW ? "Once your company is approved you can see every profile with badge and test scores, for free." : `The browsing plan (${inr(BROWSE_FEE)} a month) shows every profile with badge and test scores. You don't need it to post jobs or to unlock people who apply.`}</p>
            {!FREE_NOW && <Link href="/employer/billing-and-unlocks" className="mt-4 inline-block text-sm font-semibold underline underline-offset-4">See plan and prices</Link>}
          </Card>
        ) : <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold">{matches.length} tested match{matches.length === 1 ? "" : "es"} right now</h2>
            <Link href="/talent" className="text-sm font-semibold text-amber-700">Browse all →</Link>
          </div>
          {matches.length === 0 ? (
            <Card className="border-dashed text-center text-sm text-slate-500">No exact matches yet. Submit the requirement and we&apos;ll prioritise testing candidates that fit.</Card>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {matches.map((c) => <CandidateCard key={c.id} c={c} shortlisted={myShortlist.some((s) => s.candidateId === c.id)} onShortlist={() => toggleShortlist(c.id)} />)}
            </div>
          )}
        </section>}
      </div>
    </div>
  );
}

function F({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="flex min-w-0 flex-col gap-1.5"><label>{label}</label>{children}</div>;
}

/** Fill the form from the company's own job ad elsewhere (Naukri, LinkedIn, Indeed, careers page): a link, or its pasted text. */
function ImportBox({ onFill }: { onFill: (j: ImportedJob) => void }) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const run = async (body: { url?: string; text?: string }) => {
    setBusy(true); setMsg(null);
    try {
      const r = await fetch("/api/job-import", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const d = (await r.json().catch(() => ({}))) as { ok?: boolean; error?: string; job?: ImportedJob };
      if (!d.ok || !d.job) { setMsg({ ok: false, text: d.error ?? "Something went wrong. Please try again." }); if (body.url) setOpen(true); return; }
      onFill(d.job);
      const got = [d.job.role && "role", d.job.city && "city", d.job.slabId && "salary", d.job.skills.length && "skills", d.job.details.length && `${d.job.details.length} duty points`].filter(Boolean);
      setMsg({ ok: true, text: got.length ? `Filled ${got.join(", ")}${d.job.title ? ` from "${d.job.title}"` : ""}. Check everything below before you publish.` : "We read the job but found little to fill. Please fill the form below." });
    } catch {
      setMsg({ ok: false, text: "No internet connection. Please try again." });
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="space-y-2 rounded-2xl bg-amber-50 p-4 ring-1 ring-amber-200">
      <p className="text-sm font-semibold">Already posted this job on Naukri, LinkedIn or your website?</p>
      <p className="text-xs text-slate-600">Paste its link and we fill the form for you. Only use your own company&apos;s job.</p>
      <div className="flex gap-2">
        <input className="min-w-0 flex-1" inputMode="url" placeholder="https://www.naukri.com/job-listings-..." value={url} onChange={(e) => setUrl(e.target.value)} />
        <Button disabled={busy || url.trim().length < 8} onClick={() => run({ url })}>{busy && !open ? "Reading…" : "Fill"}</Button>
      </div>
      {!open && <button type="button" className="text-xs font-semibold text-amber-800 underline" onClick={() => setOpen(true)}>Or paste the job text</button>}
      {open && (
        <div className="space-y-2">
          <textarea rows={5} className="w-full" placeholder="Open your job, select all its text (title, location, salary, duties), copy and paste it here." value={text} onChange={(e) => setText(e.target.value)} />
          <Button variant="secondary" disabled={busy || text.trim().length < 30} onClick={() => run({ text })}>{busy ? "Reading…" : "Fill from text"}</Button>
        </div>
      )}
      {msg && <p className={cx("text-sm", msg.ok ? "text-emerald-700" : "text-red-700")}>{msg.text}</p>}
    </div>
  );
}
