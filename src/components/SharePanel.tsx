"use client";
import { useEffect, useState } from "react";
import type { Candidate } from "@/lib/types";
import { DOMAIN, BRAND } from "@/lib/config";
import { sharePath } from "@/lib/format";

export function SharePanel({ c, dark = false }: { c: Candidate; dark?: boolean }) {
  const [origin, setOrigin] = useState(`https://${DOMAIN}`);
  const [copied, setCopied] = useState(false);
  useEffect(() => setOrigin(window.location.origin), []);
  const url = `${origin}${sharePath(c)}`;
  const text = `Hi, please find my verified profile on ${BRAND}: ${c.contact.fullName}, ${c.role}, ${c.experienceYears} yrs. ${url}`;
  const btn = "inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition";
  return (
    <div className={dark ? "space-y-3" : "space-y-3 rounded-3xl bg-white p-5 ring-1 ring-slate-200"}>
      <div>
        <p className={dark ? "text-sm font-semibold text-white" : "text-sm font-semibold"}>Share your resume link</p>
        <p className={dark ? "text-xs text-slate-400" : "text-xs text-slate-500"}>Send it to companies and HR. It always shows your latest, verified profile. Your phone and email stay private; companies contact you through {BRAND}.</p>
      </div>
      <div className="flex items-center gap-2 rounded-full bg-slate-100 p-1 pl-4">
        <span className="flex-1 truncate text-sm text-slate-700">{url.replace(/^https?:\/\//, "")}</span>
        <button className={`${btn} bg-royal text-white hover:bg-royal-dark`} onClick={() => { navigator.clipboard?.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>
          {copied ? "✓ Copied" : "Copy link"}
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        <a className={`${btn} ${dark ? "bg-white/10 text-white ring-1 ring-white/20" : "bg-white text-slate-800 ring-1 ring-slate-300"} hover:opacity-90`} target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(text)}`}>WhatsApp</a>
        <a className={`${btn} ${dark ? "bg-white/10 text-white ring-1 ring-white/20" : "bg-white text-slate-800 ring-1 ring-slate-300"} hover:opacity-90`} target="_blank" rel="noreferrer" href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`}>LinkedIn</a>
        <a className={`${btn} ${dark ? "bg-white/10 text-white ring-1 ring-white/20" : "bg-white text-slate-800 ring-1 ring-slate-300"} hover:opacity-90`} href={`mailto:?subject=${encodeURIComponent(`Resume: ${c.contact.fullName}, ${c.role}`)}&body=${encodeURIComponent(text)}`}>Email</a>
        <a className={`${btn} ${dark ? "bg-white/10 text-white ring-1 ring-white/20" : "bg-white text-slate-800 ring-1 ring-slate-300"} hover:opacity-90`} target="_blank" rel="noreferrer" href={sharePath(c)}>Preview ↗</a>
      </div>
    </div>
  );
}
