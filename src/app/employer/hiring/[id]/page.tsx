"use client";

import Link from "next/link";
import { use } from "react";
import { useStore } from "@/lib/store";
import { HiringRoom } from "@/components/HiringRoom";
import { Card } from "@/components/ui";

export default function EmployerHiringCard({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { ready, db, role, company } = useStore();
  if (!ready) return null;
  const h = db.hirings.find((x) => x.id === id && (role === "owner" || x.companyId === company?.id));
  if (!h) return <Card className="text-center">Hiring card not found. <Link href="/employer/hiring" className="font-semibold underline">Back to hiring board</Link></Card>;
  return (
    <div className="space-y-4">
      <Link href="/employer/hiring" className="text-sm font-semibold text-slate-600 hover:text-slate-900">← Hiring board</Link>
      <HiringRoom h={h} as="company" />
    </div>
  );
}
