import Link from "next/link";
import { LEGAL, isPlaceholder } from "@/lib/config";

/** Renders a business detail, highlighted while it is still a placeholder. */
export function L({ k }: { k: keyof typeof LEGAL }) {
  const v = LEGAL[k];
  return isPlaceholder(v) ? <mark className="rounded bg-amber-100 px-1 text-amber-900">{v}</mark> : <>{v}</>;
}

export function LegalPage({ title, intro, children }: { title: string; intro?: React.ReactNode; children: React.ReactNode }) {
  return (
    <article className="mx-auto max-w-3xl">
      <nav className="mb-6 flex flex-wrap gap-2 text-xs font-semibold">
        {[["/privacy", "Privacy Policy"], ["/terms", "Terms of Use"], ["/refund-policy", "Refund & Cancellation"], ["/contact", "Contact Us"]].map(([h, l]) => (
          <Link key={h} href={h} className="rounded-full bg-white px-3 py-1.5 text-slate-600 ring-1 ring-slate-200 hover:text-slate-900">{l}</Link>
        ))}
      </nav>
      <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-10">
        <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
        <p className="mt-2 text-sm text-slate-500">Effective {LEGAL.effectiveDate}</p>
        {intro && <div className="mt-6 text-slate-700">{intro}</div>}
        <div className="legal mt-8 space-y-8 text-[15px] leading-relaxed text-slate-700">{children}</div>
      </div>
    </article>
  );
}

export function S({ n, title, children }: { n?: number | string; title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-bold text-slate-900">{n !== undefined && <span className="mr-2 text-slate-400">{n}.</span>}{title}</h2>
      {children}
    </section>
  );
}

export function UL({ items }: { items: React.ReactNode[] }) {
  return <ul className="list-disc space-y-1.5 pl-5">{items.map((x, i) => <li key={i}>{x}</li>)}</ul>;
}
