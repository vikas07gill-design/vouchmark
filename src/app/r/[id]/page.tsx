"use client";
import { BRAND } from "@/lib/config";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useStore } from "@/lib/store";
import { Card } from "@/components/ui";
import { ResumeView } from "@/components/ResumeView";

// Public resume link a candidate shares with companies.
export default function PublicResume() {
  const { id } = useParams<{ id: string }>();
  const { ready, db } = useStore();
  if (!ready) return null;
  // Link looks like /r/neha-k7p2xq9a: only the random code after the dash finds the profile.
  const code = decodeURIComponent(id).split("-").pop();
  const c = db.candidates.find((x) => !!x.shareCode && x.shareCode === code);
  if (!c) {
    return (
      <Card className="mx-auto max-w-lg space-y-2 text-center">
        <h1 className="text-xl font-bold">Profile not found</h1>
        <p className="text-sm text-slate-600">This resume link may be old, or the profile was removed.</p>
        <Link href="/talent" className="font-semibold text-amber-700 underline">Browse verified accountants</Link>
      </Card>
    );
  }
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <ResumeView c={c} mode="public" />
      <div className="flex flex-col items-center justify-between gap-4 rounded-3xl bg-slate-950 p-6 text-white sm:flex-row">
        <div>
          <p className="font-bold">Want to contact {c.contact.fullName.split(" ")[0]}?</p>
          <p className="text-sm text-slate-400">Log in as an employer to shortlist and unlock phone, email and documents.</p>
        </div>
        <div className="flex gap-2">
          {c.status === "Tested" && <Link href={`/talent/${c.id}`} className="rounded-full bg-amber-400 px-5 py-2.5 text-sm font-semibold text-slate-950">Contact via {BRAND}</Link>}
          <Link href="/talent" className="rounded-full px-5 py-2.5 text-sm font-semibold ring-1 ring-white/25">Browse talent</Link>
        </div>
      </div>
    </div>
  );
}
