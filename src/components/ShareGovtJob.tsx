"use client";
import { useState } from "react";

/** Share on WhatsApp / copy link for a government job notice. */
export function ShareGovtJob({ title, lastDate }: { title: string; lastDate: string }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = window.location.href;
    const text = `${title} – last date ${lastDate}`;
    if (navigator.share) { try { await navigator.share({ title, text, url }); return; } catch { return; } }
    try { await navigator.clipboard.writeText(`${text}\n${url}`); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { window.open(`https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`, "_blank", "noopener"); }
  };
  return <button onClick={share} className="press rounded-full border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold">{copied ? "Link copied ✓" : "Share"}</button>;
}
