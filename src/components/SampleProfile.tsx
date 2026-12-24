import { TierBadge } from "./ui";

/** A made-up tested profile, labelled as a sample. Shows visitors what the skill test gives. */
export function SampleProfile({ className = "" }: { className?: string }) {
  return (
    <div className={`rounded-3xl bg-white p-6 text-navy shadow-2xl ${className}`}>
      <p className="mb-3 text-xs font-semibold text-slate-500">Sample profile</p>
      <div className="flex items-center justify-between">
        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">✓ Tested &amp; Verified</span>
        <TierBadge tier="Top" />
      </div>
      <p className="mt-4 text-lg font-bold">Senior Accountant</p>
      <p className="text-sm text-slate-500">6 yrs · Gurugram · GST, TDS, Tally</p>
      <div className="mt-4 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 p-4">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700">Market standard (reference)</p>
        <p className="text-2xl font-extrabold text-emerald-900">₹40k – ₹50k <span className="text-sm font-medium">/ month</span></p>
      </div>
      <div className="mt-4 space-y-2">
        {([["GST filing", 5], ["Tally workflows", 5], ["Communication", 4]] as const).map(([l, v]) => (
          <div key={l} className="flex items-center gap-3 text-sm">
            <span className="w-28 text-slate-600">{l}</span>
            <div className="h-2 flex-1 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-emerald-500" style={{ width: `${v * 20}%` }} /></div>
            <span className="w-6 text-right font-semibold">{v}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
