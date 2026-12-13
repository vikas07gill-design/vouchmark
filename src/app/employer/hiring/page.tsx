"use client";

import Link from "next/link";
import { useStore } from "@/lib/store";
import type { Hiring, HiringStage } from "@/lib/types";
import { fmtDateTime, nextAction } from "@/lib/hiring";
import { StagePill } from "@/components/HiringRoom";
import { Card, PageHeader } from "@/components/ui";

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
  const { ready, db, role, company } = useStore();
  if (!ready) return null;
  const hs = db.hirings.filter((h) => role === "owner" || h.companyId === company?.id).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const count = (st: HiringStage[]) => hs.filter((h) => st.includes(h.stage)).length;
  const needsMe = hs.filter((h) => nextAction(h).company && !nextAction(h).company!.startsWith("Waiting"));

  return (
    <div className="space-y-6">
      <PageHeader eyebrow={role === "owner" ? "All companies (owner view)" : company?.name} title="Hiring board" sub="Every unlocked candidate gets a hiring card: interview slots, chat, automatic emails and a dated record up to the appointment letter." />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat n={hs.length - count(["Joined", "Not selected", "Withdrawn"])} l="Active candidates" />
        <Stat n={count(["Interview proposed", "Interview confirmed"])} l="In interviews" />
        <Stat n={count(["Offer sent", "Offer accepted"])} l="Offers out" />
        <Stat n={count(["Joined"])} l="Joined" />
      </div>

      {needsMe.length > 0 && (
        <Card className="border-amber-300 bg-amber-50">
          <h2 className="font-bold">Waiting on you ({needsMe.length})</h2>
          <ul className="mt-2 space-y-1 text-sm">
            {needsMe.map((h) => (
              <li key={h.id}>
                <Link href={`/employer/hiring/${h.id}`} className="font-semibold underline">{name(db, h)}</Link> · {nextAction(h).company}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {hs.length === 0 ? (
        <Card className="text-center text-slate-600">
          No hiring cards yet. Unlock a candidate from your <Link href="/employer/shortlist" className="font-semibold underline">shortlist</Link> to start one.
        </Card>
      ) : (
        <div className="grid gap-4 overflow-x-auto md:grid-cols-4 xl:grid-cols-7">
          {COLUMNS.map((col) => {
            const items = hs.filter((h) => col.stages.includes(h.stage));
            return (
              <div key={col.title} className="min-w-44 rounded-3xl bg-slate-100 p-3">
                <p className="mb-3 flex justify-between px-1 text-sm font-bold text-slate-700">{col.title}<span className="text-slate-400">{items.length}</span></p>
                <div className="space-y-2">
                  {items.map((h) => (
                    <Link key={h.id} href={`/employer/hiring/${h.id}`} className="block rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-200 transition hover:ring-slate-400">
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
      )}
    </div>
  );
}

function name(db: { candidates: { id: string; contact: { fullName: string } }[] }, h: Hiring) {
  return db.candidates.find((c) => c.id === h.candidateId)?.contact.fullName ?? h.candidateId;
}

function Stat({ n, l }: { n: number; l: string }) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-5">
      <p className="text-3xl font-extrabold">{n}</p>
      <p className="text-sm text-slate-500">{l}</p>
    </div>
  );
}
