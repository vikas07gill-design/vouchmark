"use client";
import Link from "next/link";
import { useStore } from "@/lib/store";
import { BRAND } from "@/lib/config";
import { fmtDate } from "@/lib/format";
import { Card, PageHeader } from "@/components/ui";

/** Messages the owner sent to this job seeker or company (also emailed to them). */
export default function Messages() {
  const { ready, me, company } = useStore();
  if (!ready) return null;
  const who = me ?? company;
  if (!who) return <Card className="mx-auto max-w-md text-sm">Please <Link href="/login" className="font-semibold underline">log in</Link> to see your messages.</Card>;
  const list = [...(who.notices ?? [])].reverse();
  const edit = me ? { href: "/candidate/resume", label: "Update my profile" } : { href: "/employer/billing-and-unlocks#company-details", label: "Update company details" };
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader eyebrow={BRAND} title="Messages" sub={`Notes from the ${BRAND} team about your ${me ? "profile" : "account"}. A copy also goes to your email.`} />
      {list.length === 0 && <Card className="text-sm text-slate-500">No messages yet.</Card>}
      <div className="space-y-4">
        {list.map((n) => (
          <Card key={n.id} className="space-y-2">
            <p className="text-xs text-slate-500">{fmtDate(n.at.slice(0, 10))}</p>
            <h2 className="font-bold">{n.subject}</h2>
            <p className="whitespace-pre-line text-sm text-slate-700">{n.text.replace(/:?[ \t]*https:\/\/\S+/g, ".").replace(/\.\./g, ".").trim()}</p>
            <Link href={edit.href} className="inline-block press rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white">{edit.label}</Link>
          </Card>
        ))}
      </div>
    </div>
  );
}
