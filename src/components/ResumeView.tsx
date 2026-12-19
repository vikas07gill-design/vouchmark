"use client";
import { sharePath } from "@/lib/format";
import type { Candidate, DocMeta, Skill } from "@/lib/types";
import { DOC_LABELS, scoreLabels, type ScoreKey } from "@/lib/types";
import { isFinanceRole } from "@/lib/roles";
import { slabById, BRAND, DOMAIN } from "@/lib/config";
import { inr } from "@/lib/format";
import { splitSummary } from "@/lib/resumeStrength";
import { DocChip, useDocUrl } from "./Docs";
import { TierBadge, cx } from "./ui";

export type ResumeMode = "owner" | "public" | "employer" | "evaluator";

const ym = (s?: string) => (s ? new Date(s + "-01").toLocaleDateString("en-IN", { month: "short", year: "numeric" }) : "Present");
function duration(from: string, to?: string) {
  if (!from) return "";
  const a = new Date(from + "-01"), b = to ? new Date(to + "-01") : new Date();
  const m = Math.max(1, (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth() + 1);
  const y = Math.floor(m / 12), mm = m % 12;
  return [y && `${y} yr${y > 1 ? "s" : ""}`, mm && `${mm} mo`].filter(Boolean).join(" ");
}
const GROUPS: [string, Skill[]][] = [
  ["Accounting software", ["Tally", "Busy", "Excel"]],
  ["Tax & compliance", ["GST", "TDS"]],
  ["Core accounting", ["Book Closing", "Reconciliation", "Entry Work"]],
];

export function ResumeView({ c, mode = "owner", onVerify }: { c: Candidate; mode?: ResumeMode; onVerify?: (docId: string, v: boolean) => void }) {
  const r = c.resume;
  const photo = useDocUrl(r?.photoDocId ? r.docs[r.photoDocId] : undefined);
  const slab = slabById(c.evaluation?.slabId);
  const ev = c.evaluation;
  const docs = Object.values(r?.docs ?? {}).filter((d) => d.kind !== "photo");
  const verified = docs.filter((d) => d.verified).length;
  const showContact = mode !== "public"; // public link never shows phone or email
  const current = r?.jobs.find((j) => !j.to);
  const topEdu = r?.education[0];
  const canOpen = mode !== "public";

  const docLine = (id?: string) => {
    const m: DocMeta | undefined = id ? r?.docs[id] : undefined;
    if (!m) return null;
    if (canOpen) return <DocChip key={m.id} m={m} onVerify={onVerify ? (v) => onVerify(m.id, v) : undefined} />;
    return (
      <span key={m.id} className={cx("rounded-full px-2.5 py-0.5 text-[11px] font-semibold", m.verified ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200" : "bg-slate-100 text-slate-500")}>
        {m.verified ? "✓" : "•"} {DOC_LABELS[m.kind]}{m.verified ? " verified" : " on file"}
      </span>
    );
  };

  return (
    <article className="overflow-hidden break-words rounded-3xl bg-white shadow-sm ring-1 ring-slate-200">
      {/* Header */}
      <header className="flex flex-col gap-6 bg-slate-950 p-6 text-white sm:flex-row sm:items-center sm:p-8">
        <div className="h-32 w-24 shrink-0 overflow-hidden rounded-xl bg-white ring-4 ring-white/10">
          {photo ? <img src={photo} alt={`${c.contact.fullName} photo`} className="h-full w-full object-cover" /> : (
            <span className="grid h-full w-full place-items-center bg-gradient-to-br from-amber-400 to-orange-500 text-3xl font-extrabold text-white">
              {c.contact.fullName.split(" ").map((x) => x[0]).slice(0, 2).join("")}
            </span>
          )}
        </div>
        <div className="flex-1">
          <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{c.contact.fullName}</h2>
          <p className="mt-1 text-lg text-amber-300">{c.role}</p>
          {r?.headline && <p className="mt-0.5 text-sm font-medium text-slate-200">{r.headline}</p>}
          <p className="text-sm text-slate-400">{c.city} · {c.experienceYears} years experience{r?.openToRelocate && " · Open to relocation"}</p>
          {showContact ? (
            <p className="mt-2 text-sm text-slate-300">📞 {c.contact.phone}{c.contact.phoneVerified === false && <span className="ml-1 rounded bg-amber-100 px-1.5 text-[11px] font-semibold text-amber-800">mobile not verified</span>} · ✉️ {c.contact.email}</p>
          ) : <p className="mt-2 text-sm text-slate-400">Contact via {BRAND}</p>}
          <div className="mt-3 flex flex-wrap gap-2 text-xs">
            {ev ? <TierBadge tier={ev.tier} /> : <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-semibold">Not yet tested</span>}
            {slab && <span className="rounded-full bg-emerald-400/15 px-2.5 py-0.5 font-semibold text-emerald-300 ring-1 ring-emerald-400/30">Market standard {slab.label}</span>}
            {verified > 0 && <span className="rounded-full bg-white px-2.5 py-0.5 font-semibold text-slate-900">✓ {verified} documents verified</span>}
          </div>
        </div>
      </header>

      <div className="space-y-8 p-6 sm:p-8">
        {/* At a glance */}
        <Section n={1} title="At a glance">
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Fact k="Experience" v={`${c.experienceYears} years`} />
            <Fact k="Current role" v={current ? `${current.title}, ${current.company}` : c.role} />
            <Fact k="Location" v={r?.openToRelocate ? `${c.city} · open to relocation` : c.city} />
            <Fact k="Expected in-hand salary" v={`${inr(c.expectedSalary)}/mo`} />
            <Fact k="Notice period" v={r?.noticePeriod || "Not specified"} />
            <Fact k="Qualification" v={topEdu ? topEdu.degree : "—"} />
          </dl>
        </Section>

        {r?.summary?.trim() && (() => {
          const { points } = splitSummary(r.summary);
          const intro = splitSummary(r.summary).intro.trim();
          return (
            <>
              {intro && (
                <Section n={2} title="Professional summary">
                  <p className="leading-relaxed text-slate-700">{intro}</p>
                </Section>
              )}
              {points.length > 0 && (
                <Section n={2} title="Work performed">
                  <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-700 marker:text-amber-500">
                    {points.map((p, i) => <li key={i}><Point text={p} /></li>)}
                  </ul>
                </Section>
              )}
            </>
          );
        })()}

        <Section n={3} title="Skills">
          {r?.competencies && r.competencies.length > 0 && (
            <div className="mb-3 flex flex-wrap gap-2">
              {r.competencies.map((x) => <span key={x} className="press rounded-full bg-slate-900 px-3 py-1 text-sm font-medium text-white">{x}</span>)}
            </div>
          )}
          {!isFinanceRole(c.role) ? (
            c.skills.length > 0 && <div className="flex flex-wrap gap-2">{c.skills.map((x) => <span key={x} className="rounded-full bg-slate-100 px-3 py-1 text-sm font-medium text-slate-800 ring-1 ring-slate-200">{x}</span>)}</div>
          ) : <div className="grid gap-3 sm:grid-cols-3">
            {GROUPS.map(([g, list]) => {
              const has = list.filter((s) => c.skills.includes(s));
              return (
                <div key={g} className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs font-semibold text-slate-500">{g}</p>
                  <p className="mt-1 font-semibold text-slate-900">{has.length ? has.join(", ") : "—"}</p>
                </div>
              );
            })}
          </div>}
          {ev && (
            <div className="mt-4 grid gap-x-8 gap-y-2 sm:grid-cols-2">
              {(Object.keys(scoreLabels(isFinanceRole(c.role))) as ScoreKey[]).map((k) => (
                <div key={k} className="flex items-center gap-3 text-sm">
                  <span className="min-w-0 flex-1 text-slate-600 sm:w-44 sm:flex-none">{scoreLabels(isFinanceRole(c.role))[k]}</span>
                  <span className="flex shrink-0 gap-0.5">{[1, 2, 3, 4, 5].map((i) => <span key={i} className={cx("h-2.5 w-5 rounded-sm", i <= ev.scores[k] ? "bg-emerald-500" : "bg-slate-200")} />)}</span>
                </div>
              ))}
              <p className="text-xs text-slate-400 sm:col-span-2">Scores from a live {BRAND} observation test on {new Date(ev.date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}.</p>
            </div>
          )}
        </Section>

        {r && r.jobs.length > 0 && (
          <Section n={4} title="Work experience">
            <ol className="relative space-y-6 border-l-2 border-slate-200 pl-6">
              {/* By joining date: the current ("Present") job on top, then each earlier one below it. */}
              {[...r.jobs].sort((a, b) => Number(!a.to) === Number(!b.to) ? (b.from || "").localeCompare(a.from || "") : a.to ? 1 : -1).map((j) => (
                <li key={j.id} className="relative">
                  <span className={cx("absolute -left-[33px] top-1 h-4 w-4 rounded-full ring-4 ring-white", j.to ? "bg-slate-300" : "bg-amber-500")} />
                  <p className="text-lg font-extrabold leading-snug text-slate-900">{j.company}</p>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <p className="text-sm font-semibold text-amber-700">{j.title}</p>
                    <p className="text-xs font-medium text-slate-500">{ym(j.from)} – {ym(j.to)} · {duration(j.from, j.to)}</p>
                  </div>
                  {j.verifiedBy && <p className="mt-1 inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">✓ Employment verified · {j.verifiedBy}</p>}
                  <div className="mt-2 flex flex-wrap gap-2">{(["joining", "experience", "relieving", "payslip"] as const).map((k) => docLine(j.docIds[k]))}</div>
                </li>
              ))}
            </ol>
          </Section>
        )}

        {r && r.education.length > 0 && (
          <Section n={5} title="Education">
            {/* Phone: one card per qualification, so nothing is cut off. */}
            <div className="space-y-3 sm:hidden">
              {r.education.map((e) => (
                <div key={e.id} className="rounded-2xl bg-slate-50 p-4 text-sm">
                  <p className="font-semibold text-slate-900">{e.degree}</p>
                  <p className="text-slate-600">{e.institute}</p>
                  <p className="mt-1 text-xs text-slate-500">{[e.year, e.score].filter(Boolean).join(" · ")}</p>
                  {e.certDocId && <div className="mt-2">{docLine(e.certDocId)}</div>}
                </div>
              ))}
            </div>
            <div className="hidden overflow-x-auto rounded-2xl ring-1 ring-slate-200 sm:block">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs text-slate-500">
                  <tr><th className="p-3">Qualification</th><th className="p-3">Institute</th><th className="p-3">Year</th><th className="p-3">Result</th><th className="p-3">Certificate</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {r.education.map((e) => (
                    <tr key={e.id}>
                      <td className="p-3 font-semibold">{e.degree}</td>
                      <td className="p-3 text-slate-600">{e.institute}</td>
                      <td className="p-3 text-slate-600">{e.year}</td>
                      <td className="p-3 text-slate-600">{e.score || "—"}</td>
                      <td className="p-3">{docLine(e.certDocId) ?? <span className="text-xs text-slate-400">—</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>
        )}

        {r && (r.certifications.length > 0 || r.languages.length > 0) && (
          <Section n={6} title="Certifications & languages">
            <div className="flex flex-wrap gap-2">
              {r.certifications.map((x) => <span key={x} className="rounded-full bg-amber-50 px-3 py-1 text-sm font-medium text-amber-900 ring-1 ring-amber-200">🎓 {x}</span>)}
              {r.languages.map((x) => <span key={x} className="rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-700">🗣 {x}</span>)}
            </div>
          </Section>
        )}

        {ev && mode !== "public" && (
          <Section n={7} title="Evaluator notes">
            <p className="rounded-2xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">{ev.notes}</p>
          </Section>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-amber-50 to-orange-50 p-4 text-sm ring-1 ring-amber-200">
          <p><b>{BRAND} verified profile.</b> {docs.length > 0 ? `${verified} of ${docs.length} documents checked by our team.` : "Documents not yet uploaded."}</p>
          {c.shareCode && <p className="break-all text-xs text-slate-500">{DOMAIN}{sharePath(c)}</p>}
        </div>
      </div>
    </article>
  );
}

function Section({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-900">
        <span className="h-4 w-1.5 rounded-full bg-amber-500" data-n={n} />{title}
      </h3>
      {children}
    </section>
  );
}
function Fact({ k, v }: { k: string; v: string }) {
  return (
    <div className="rounded-2xl bg-slate-50 p-3">
      <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{k}</dt>
      <dd className="mt-0.5 text-sm font-semibold text-slate-900">{v}</dd>
    </div>
  );
}
/** "Budgeting & Forecasting: Led the annual budget" shows its label in bold. */
function Point({ text }: { text: string }) {
  const m = text.match(/^([^:]{3,45}):\s+(.+)$/);
  if (!m || /\d$/.test(m[1])) return <>{text}</>;
  return <><b className="font-semibold text-slate-800">{m[1]}:</b> {m[2]}</>;
}
