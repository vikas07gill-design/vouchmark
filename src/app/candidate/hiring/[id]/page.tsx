"use client";

import Link from "next/link";
import { use } from "react";
import { useStore } from "@/lib/store";
import { HiringRoom } from "@/components/HiringRoom";
import { Button, Card } from "@/components/ui";

export default function CandidateHiringCard({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { ready, db, me, signInAs } = useStore();
  if (!ready) return null;
  const h = db.hirings.find((x) => x.id === id);
  if (!h) return <Card className="text-center">This application was not found. <Link href="/candidate/dashboard" className="font-semibold underline">Go to my dashboard</Link></Card>;
  if (me?.id !== h.candidateId) {
    const c = db.candidates.find((x) => x.id === h.candidateId);
    return (
      <Card className="mx-auto max-w-lg space-y-3 text-center">
        <h1 className="text-xl font-bold">Sign in to see this application</h1>
        <p className="text-sm text-slate-600">Only the candidate can open their hiring card.</p>
        {c && <Button onClick={() => signInAs(c.id)}>Demo: continue as {c.contact.fullName}</Button>}
      </Card>
    );
  }
  return (
    <div className="space-y-4">
      <Link href="/candidate/dashboard" className="text-sm font-semibold text-slate-600 hover:text-slate-900">← My dashboard</Link>
      <HiringRoom h={h} as="candidate" />
    </div>
  );
}
