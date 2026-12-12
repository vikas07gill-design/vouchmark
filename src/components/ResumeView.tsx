"use client";
import type { Candidate, DocMeta } from "@/lib/types";
import { slabById } from "@/lib/config";
import { DocChip, useDocUrl } from "./Docs";
import { TierBadge } from "./ui";

const ym = (s?: string) => (s ? new Date(s + "-01").toLocaleDateString("en-IN", { month: "short", year: "numeric" }) : "Present");

export function ResumeView({ c, showDocs = true, onVerify }: { c: Candidate; showDocs?: boolean; onVerify?: (docId: string, v: boolean) => void }) {
  const r = c.resume;
  const photo = useDocUrl(r?.photoDocId ? r.docs[r.photoDocId] : undefined);
  const slab = slabById(c.evaluation?.slabId);
  const doc = (id?: string): DocMeta | undefined => (id ? r?.docs[id] : undefined);
  const chip = (id?: string) => { const m = doc(id); return m && showDocs ? <DocChip key={m.id} m={m} onVerify={onVerify ? (v) => onVerify(m.id, v) : undefined} /> : null; };
  const verifiedCount = r ? Object.values(r.docs).filter((d) => d.verified).length : 0;

  return (
    <article className="resume-print rounded-3xl bg-white p-8 shadow-sm ring-1 ring-slate-200">
      <header className="flex items-start gap-5 border-b border-slate-200 pb-6">
        <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500">
          {photo ? <img src={photo} alt="" className="h-full w-full object-cover" /> : (
            <span className="grid h-full w-full place-items-center text-2xl font-extrabold text-white">{c.contact.fullName.split(" ").map((x) => x[0]).slice(0, 2).join("")}</span>
          )}
        </div>
        <div className="flex-1">
          <h2 className="text-2xl font-extrabold tracking-tight">{c.contact.fullName}</h2>
          <p className="text-slate-600">{c.role} · {c.experienceYears} yrs · {c.city}</p>
          <p className="mt-1 text-sm text-slate-500">{c.contact.phone} · {c.contact.email}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
            {c.evaluation && <TierBadge tier={c.evaluation.tier} />}
            {slab && <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-800 ring-1 ring-emerald-200">{slab.label}</span>}
            {verifiedCount > 0 && <span className="rounded-full bg-slate-900 px-2 py-0.5 font-semibold text-white">✓ {verifiedCount} documents verified</span>}
          </div>
        </div>
      </header>

      {r?.summary && <Section title="Summary"><p className="text-sm leading-relaxed text-slate-700">{r.summary}</p></Section>}

      <Section title="Skills">
        <p className="text-sm text-slate-700">{c.skills.join(" · ")}</p>
      </Section>

      {r && r.jobs.length > 0 && (
        <Section title="Work experience">
          <div className="space-y-5">
            {[...r.jobs].sort((a, b) => b.from.localeCompare(a.from)).map((j) => (
              <div key={j.id}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-semibold">{j.title} · {j.company}</p>
                  <p className="text-xs text-slate-500">{ym(j.from)} – {ym(j.to)}</p>
                </div>
                {j.duties && <p className="mt-1 whitespace-pre-line text-sm text-slate-600">{j.duties}</p>}
                {showDocs && <div className="mt-2 flex flex-wrap gap-2 print:hidden">{(["joining", "experience", "relieving", "payslip"] as const).map((k) => chip(j.docIds[k]))}</div>}
              </div>
            ))}
          </div>
        </Section>
      )}

      {r && r.education.length > 0 && (
        <Section title="Education">
          <div className="space-y-3">
            {r.education.map((e) => (
              <div key={e.id} className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-semibold">{e.degree}</p>
                  <p className="text-sm text-slate-500">{e.institute} · {e.year}{e.score && ` · ${e.score}`}</p>
                </div>
                {showDocs && <span className="print:hidden">{chip(e.certDocId)}</span>}
              </div>
            ))}
          </div>
        </Section>
      )}

      {r && (r.certifications.length > 0 || r.languages.length > 0) && (
        <Section title="Certifications & languages">
          <p className="text-sm text-slate-700">{[...r.certifications, ...r.languages.map((l) => `${l} (language)`)].join(" · ")}</p>
        </Section>
      )}

      {c.evaluation && (
        <Section title="Grammerflow evaluation">
          <p className="text-sm text-slate-700">{c.evaluation.notes}</p>
        </Section>
      )}
    </article>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-6">
      <h3 className="mb-2 text-xs font-bold uppercase tracking-widest text-amber-600">{title}</h3>
      {children}
    </section>
  );
}
