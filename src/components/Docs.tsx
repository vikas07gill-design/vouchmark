"use client";
import { useEffect, useRef, useState } from "react";
import { DOC_LABELS, type DocKind, type DocMeta } from "@/lib/types";
import { MAX_PDF_BYTES, compressImage, deleteFile, getFile, kb, putFile } from "@/lib/files";
import { todayISO } from "@/lib/format";
import { cx } from "./ui";

export function DocUpload({ kind, onUploaded, label, accept = "image/*,application/pdf" }: { kind: DocKind; onUploaded: (m: DocMeta) => void; label?: string; accept?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  return (
    <span className="inline-flex flex-col">
      <button type="button" disabled={busy} onClick={() => ref.current?.click()}
        className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-slate-400 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-slate-900 hover:bg-slate-50 disabled:opacity-50">
        {busy ? "Compressing…" : `⬆ ${label ?? DOC_LABELS[kind]}`}
      </button>
      <input ref={ref} type="file" accept={accept} hidden onChange={async (e) => {
        const f = e.target.files?.[0];
        e.target.value = "";
        if (!f) return;
        setErr("");
        setBusy(true);
        try {
          let blob: Blob = f;
          if (f.type.startsWith("image/")) blob = await compressImage(f, kind === "photo" ? 500 : 1400);
          else if (f.type === "application/pdf") { if (f.size > MAX_PDF_BYTES) throw new Error(`PDF is ${kb(f.size)}. Please keep PDFs under 2 MB, or upload a photo instead.`); }
          else throw new Error("Use a photo (JPG/PNG) or a PDF.");
          const id = `doc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
          await putFile(id, blob);
          onUploaded({ id, kind, name: f.name, mime: blob.type || f.type, originalBytes: f.size, storedBytes: blob.size, uploadedAt: todayISO(), verified: false });
        } catch (x) {
          setErr((x as Error).message);
        } finally {
          setBusy(false);
        }
      }} />
      {err && <span className="mt-1 max-w-xs text-xs text-rose-600">{err}</span>}
    </span>
  );
}

export function DocChip({ m, onRemove, onVerify }: { m: DocMeta; onRemove?: () => void; onVerify?: (v: boolean) => void }) {
  const saved = m.originalBytes > m.storedBytes ? Math.round((1 - m.storedBytes / m.originalBytes) * 100) : 0;
  return (
    <span className={cx("inline-flex flex-wrap items-center gap-2 rounded-xl px-3 py-1.5 text-xs ring-1", m.verified ? "bg-emerald-50 ring-emerald-200" : "bg-white ring-slate-200")}>
      <span>{m.mime === "application/pdf" ? "📄" : "🖼"}</span>
      <button type="button" className="max-w-[10rem] truncate font-medium hover:underline" title={m.name} onClick={() => openDoc(m)}>{DOC_LABELS[m.kind]}</button>
      <span className="text-slate-400">{m.sample ? "sample" : kb(m.storedBytes)}{saved > 0 && ` · ${saved}% smaller`}</span>
      {m.verified ? <span className="font-semibold text-emerald-700">✓ Verified</span> : <span className="text-amber-700">Pending check</span>}
      {onVerify && <button type="button" className="press rounded-full bg-slate-900 px-2 py-0.5 text-white" onClick={() => onVerify(!m.verified)}>{m.verified ? "Undo" : "Verify"}</button>}
      {onRemove && <button type="button" className="text-slate-400 hover:text-rose-600" onClick={() => { if (!m.sample) deleteFile(m.id); onRemove(); }}>✕</button>}
    </span>
  );
}

async function openDoc(m: DocMeta) {
  if (m.sample) { window.alert("This is a sample document in the demo. Upload your own to view it."); return; }
  const b = await getFile(m.id);
  if (!b) { window.alert("File not found on this device."); return; }
  window.open(URL.createObjectURL(b), "_blank");
}

export function useDocUrl(m?: DocMeta) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    let u: string | undefined;
    if (m && !m.sample) getFile(m.id).then((b) => { if (b) { u = URL.createObjectURL(b); setUrl(u); } });
    else setUrl(undefined);
    return () => { if (u) URL.revokeObjectURL(u); };
  }, [m]);
  return url;
}
