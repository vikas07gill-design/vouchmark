"use client";

import Link from "next/link";
import { useStore } from "@/lib/store";
import type { Hiring, HiringStage } from "@/lib/types";
import { fmtDateTime, nextAction } from "@/lib/hiring";
import { StagePill } from "@/components/HiringRoom";
import { Card, cx } from "@/components/ui";
import { DoNext, Fold, GlassStat, Tile, TiltCard } from "@/components/depth";
import { inr, todayISO } from "@/lib/format";
import { BROWSE_FEE } from "@/lib/config";

const COLUMNS: { title: string; stages: HiringStage[] }[] = [
  { title: "Applications", stages: ["Applied"] },
  { title: "To schedule", stages: ["Unlocked"] },
  { title: "Interviewing", stages: ["Interview proposed", "Interview confirmed"] },
  { title: "Decision", stages: ["Interview done"] },
  { title: "Offer", stages: ["Offer sent", "Offer accepted"] },
  { title: "Joined", stages: ["Joined"] },
  { title: "Closed", stages: ["Not selected", "Withdrawn"] },
];

export default function HiringBoard() {
  const { ready, db, role, company, companyAccess, myShortlist } = useStore();
  if (!ready) return null;
  const hs = db.hirings.filter((h) => role === "owner" || h.companyId === company?.id).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const count = (st: HiringStage[]) => hs.filter((h) => st.includes(h.stage)).length;
  const needsMe = hs.filter((h) => nextAction(h).company && !nextAction(h).company!.startsWith("Waiting"));
  const isCo = role === "company";
  const myJobs = db.requirements.filter((r) => r.companyId === company?.id);
  const subEnd = company?.subscription?.end;
  const planDays = subEnd ? Math.max(0, Math.round((Date.parse(subEnd) - Date.parse(todayISO())) / 86400000) + 1) : 0;
  // The single most useful next step for this employer.
  const next = !isCo ? undefined
    : needsMe[0] ? { text: `${name(db, needsMe[0])}: ${nextAction(needsMe[0]).company}`, cta: "Open", href: `/employer/hiring/${needsMe[0].id}` }
    : companyAccess === "pending" ? { text: "We're checking your GST details. Approval usually takes one working day.", cta: "Details", href: "/employer/billing-and-unlocks" }
    : companyAccess !== "active" ? { text: `Start the ${inr(BROWSE_FEE)}/month plan to see every profile`, cta: "Start plan", href: "/employer/billing-and-unlocks" }
    : myJobs.length === 0 ? { text: "Post your first job and see matching tested accountants", cta: "Post job", href: "/employer/post" }
    : myShortlist.length === 0 ? { text: "Shortlist a few verified accountants to compare them", cta: "Find talent", href: "/talent" }
    : planDays <= 7 ? { text: `Your plan ends in ${planDays} day${planDays === 1 ? "" : "s"}. Renew to keep browsing.`, cta: "Renew", href: "/employer/billing-and-unlocks" }
    : { text: "Unlock a shortlisted profile to start a hiring card", cta: "Shortlist", href: "/employer/shortlist" };

  return (
    <div className="space-y-6">
      <TiltCard>
        <p className="text-xs font-semibold uppercase tracking-wider text-amber-400">{role === "owner" ? "All companies (owner view)" : company?.name}</p>
        <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">Hiring board</h1>
        <p className="mt-1 text-sm text-slate-400">Every unlocked candidate gets a card: slots, chat, emails and offer letter.</p>
        <div className="mt-5 grid grid-cols-4 gap-2 sm:gap-3">
          <GlassStat n={hs.length - count(["Joined", "Not selected", "Withdrawn"])} l="Active" />
          <GlassStat n={count(["Interview proposed", "Interview confirmed"])} l="In interviews" />
          <GlassStat n={count(["Offer sent", "Offer accepted"])} l="Offers out" />
          <GlassStat n={count(["Joined"])} l="Joined" />
        </div>
      </TiltCard>

      {isCo && (
        <div className="grid grid-cols-4 gap-2 sm:gap-3">
          <Tile href="/talent" icon="🔍" label="Find talent" tone="from-sky-400 to-blue-600" />
          <Tile href="/employer/post" icon="➕" n={myJobs.length} label="Post a job" tone="from-violet-400 to-purple-600" />
          <Tile href="/employer/shortlist" icon="⭐" n={myShortlist.length} label="Shortlist" tone="from-amber-300 to-orange-500" />
          <Tile href="/employer/billing-and-unlocks" icon="💳" label={companyAccess === "active" ? `Plan · ${planDays} days left` : "Billing"} tone="from-emerald-400 to-teal-600" />
        </div>
      )}

      {next && <DoNext {...next} />}

      {needsMe.length > 1 && (
        <Fold title="Waiting on you" note={`${needsMe.length}`} open>
          <ul className="space-y-2">
            {needsMe.map((h) => (
              <li key={h.id}>
                <Link href={`/employer/hiring/${h.id}`} className="lift flex items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-3 text-sm">
                  <span><b>{name(db, h)}</b> · {nextAction(h).company}</span><span className="text-slate-400">›</span>
                </Link>
              </li>
            ))}
          </ul>
        </Fold>
      )}

      {hs.length === 0 ? (
        <Card className="text-center text-slate-600">
          No hiring cards yet. Unlock a candidate from your <Link href="/employer/shortlist" className="font-semibold underline">shortlist</Link> to start one.
        </Card>
      ) : (
        <>
        <p className="text-xs text-slate-500 md:hidden">Empty stages are hidden on phones.</p>
        <div className="grid gap-4 overflow-x-auto md:grid-cols-4 xl:grid-cols-7">
          {COLUMNS.map((col) => {
            const items = hs.filter((h) => col.stages.includes(h.stage));
            return (
              <div key={col.title} className={cx("min-w-44 rounded-3xl bg-white/70 p-3 shadow-[inset_0_1px_0_#fff,0_8px_20px_-16px_rgba(15,23,42,.4)] ring-1 ring-slate-200", !items.length && "hidden md:block")}>
                <p className="mb-3 flex justify-between px-1 text-sm font-bold text-slate-700">{col.title}<span className="text-slate-400">{items.length}</span></p>
                <div className="space-y-2">
                  {items.map((h) => (
                    <Link key={h.id} href={`/employer/hiring/${h.id}`} className="lift block rounded-2xl bg-white p-3 shadow-[0_4px_0_#e2e8f0] ring-1 ring-slate-200">
                      <p className="font-semibold text-slate-900">{name(db, h)}</p>
                      <p className="text-xs text-slate-500">{h.role}{role === "owner" ? ` · ${h.company}` : ""}</p>
                      <div className="mt-2"><StagePill stage={h.stage} /></div>
                      {nextAction(h).company && <p className="mt-2 text-xs text-slate-600">→ {nextAction(h).company}</p>}
                      <p className="mt-2 text-[11px] text-slate-400">Updated {fmtDateTime(h.updatedAt)}{h.messages.length ? ` · 💬 ${h.messages.length}` : ""}</p>
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
        </>
      )}
    </div>
  );
}

function name(db: { candidates: { id: string; contact: { fullName: string } }[] }, h: Hiring) {
  return db.candidates.find((c) => c.id === h.candidateId)?.contact.fullName ?? h.candidateId;
}

