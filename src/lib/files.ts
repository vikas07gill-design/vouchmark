"use client";
// Documents are stored on the server. Only the owner of a document, an employer who
// unlocked that profile, and the owner dashboard can open it (photos are public).
export async function putFile(id: string, b: Blob) {
  const r = await fetch(`/api/files/${encodeURIComponent(id)}`, { method: "PUT", headers: { "content-type": b.type || "application/octet-stream" }, body: b });
  if (!r.ok) {
    const j = (await r.json().catch(() => ({}))) as { error?: string };
    throw new Error(j.error ?? "Upload failed");
  }
}
export async function getFile(id: string): Promise<Blob | undefined> {
  const r = await fetch(`/api/files/${encodeURIComponent(id)}`);
  return r.ok ? r.blob() : undefined;
}
export async function deleteFile(id: string) {
  await fetch(`/api/files/${encodeURIComponent(id)}`, { method: "DELETE" });
}

export const MAX_PDF_BYTES = 2 * 1024 * 1024;

/** Shrinks photos/scans: max 1400px on the long side, WebP (JPEG fallback) at ~70% quality. */
export async function compressImage(file: File, maxSide = 1400, quality = 0.7): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  const toBlob = (type: string) => new Promise<Blob | null>((r) => canvas.toBlob(r, type, quality));
  const out = (await toBlob("image/webp")) ?? (await toBlob("image/jpeg"));
  if (!out) throw new Error("Could not compress image");
  return out.size < file.size ? out : file;
}

export const kb = (n: number) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
