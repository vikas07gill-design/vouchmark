// The kind of accounts work a job is. Each kind has its own colour on the site, so the colour means something.
export type JobKind = "payables" | "reporting" | "tax" | "accounts";

/** Class names are written in full so Tailwind finds them. */
export const JOB_KINDS: { id: JobKind; label: string; match: RegExp | null; solid: string }[] = [
  { id: "tax", label: "GST, TDS and tax", match: /\b(tax\w*|gst|tds)\b/i, solid: "bg-leaf text-white" },
  { id: "payables", label: "Payables and billing", match: /\b(payables?|receivables?|billing|invoic\w*)\b/i, solid: "bg-rose-kind text-white" },
  { id: "reporting", label: "Closing and reporting", match: /\b(record to report|r2r|investment|finance|financial|audit\w*|closing|report\w*)\b/i, solid: "bg-sky-kind text-navy" },
  { id: "accounts", label: "Accountant and fresher", match: null, solid: "bg-sun text-navy" },
];

/** First match wins; anything else is general accounts work. */
export const jobKind = (title: string) => JOB_KINDS.find((k) => k.match?.test(title)) ?? JOB_KINDS[JOB_KINDS.length - 1];
export const isJobKind = (v: string): v is JobKind => JOB_KINDS.some((k) => k.id === v);
