"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useStore } from "@/lib/store";
import { Button, Card, Lock } from "@/components/ui";
import { ResumeView } from "@/components/ResumeView";

// Employer view of a resume + document vault. Only available once the employer has unlocked the candidate.
export default function EmployerResume() {
  const { id } = useParams<{ id: string }>();
  const { ready, db, isUnlocked } = useStore();
  if (!ready) return null;
  const c = db.candidates.find((x) => x.id === id);
  if (!c || c.status !== "Tested" || !isUnlocked(id)) {
    return (
      <Card className="mx-auto max-w-lg space-y-3 text-center">
        <p className="mx-auto w-fit text-slate-400"><Lock /></p>
        <h1 className="text-xl font-bold">Resume locked</h1>
        <p className="text-sm text-slate-600">Resumes and verified documents open after you shortlist and unlock a tested candidate.</p>
        <Link href="/employer/shortlist" className="font-semibold text-amber-700 underline">Go to shortlist</Link>
      </Card>
    );
  }
  return (
    <div className="mx-auto max-w-3xl space-y-3">
      <div className="no-print flex items-center justify-between">
        <Link href="/employer/shortlist" className="text-sm text-slate-500">← Shortlist</Link>
        <Button onClick={() => window.print()}>Download PDF</Button>
      </div>
      <ResumeView c={c} />
    </div>
  );
}
