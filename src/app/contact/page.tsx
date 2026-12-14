import Link from "next/link";
import type { Metadata } from "next";
import { BRAND, LEGAL } from "@/lib/config";
import { LegalPage, L, S } from "@/components/Legal";

export const metadata: Metadata = { title: `Contact Us · ${BRAND}` };

export default function Contact() {
  return (
    <LegalPage title="Contact Us" intro={<p>We&apos;re happy to help job seekers and employers. Write to us and we&apos;ll reply within 1 working day.</p>}>
      <div className="grid gap-4 sm:grid-cols-2">
        {[
          ["Support & billing", <L key="e" k="email" />],
          ...(LEGAL.phone ? [["Phone", <L key="p" k="phone" />]] : []),
          ["Hours", <L key="h" k="hours" />],
          ["Privacy & complaints", <L key="g" k="grievanceEmail" />],
        ].map(([t, v]) => (
          <div key={t as string} className="rounded-2xl bg-slate-50 p-5 ring-1 ring-slate-200">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{t}</p>
            <p className="mt-1 font-semibold text-slate-900">{v}</p>
          </div>
        ))}
      </div>
      {LEGAL.address && (
        <S title="Registered office">
          <p><L k="businessName" /><br /><L k="address" /></p>
        </S>
      )}
      <S title="Grievance Officer">
        <p>Our <L k="grievanceOfficer" /> is reachable at <L k="grievanceEmail" />. Complaints are acknowledged within 24 hours and resolved within 15 days, as described in our <Link className="underline" href="/privacy">Privacy Policy</Link>.</p>
      </S>
      <S title="Refunds">
        <p>See our <Link className="underline" href="/refund-policy">Refund &amp; Cancellation Policy</Link> for how refunds work.</p>
      </S>
    </LegalPage>
  );
}
