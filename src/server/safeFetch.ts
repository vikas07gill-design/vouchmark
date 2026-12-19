import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { getDocumentProxy } from "unpdf";
import { pageText } from "@/lib/jobImport";
import { piecesToLines, type TextPiece } from "@/lib/resumeParse";

/** Private, loopback and other non-public addresses: never fetched, so a link can't reach our own server. */
function privateIp(ip: string): boolean {
  if (isIP(ip) === 6) {
    const v = ip.toLowerCase();
    if (v.startsWith("::ffff:")) return privateIp(v.slice(7));
    return v === "::" || v === "::1" || /^f[cd]/.test(v) || /^fe[89ab]/.test(v);
  }
  const [a, b] = ip.split(".").map(Number);
  return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224;
}

/** Public http(s) links only (many state government sites still use plain http). */
async function safeUrl(raw: string) {
  let u: URL;
  try { u = new URL(raw); } catch { return undefined; }
  if (!/^https?:$/.test(u.protocol) || u.username || u.password || (u.port && u.port !== "443" && u.port !== "80")) return undefined;
  const host = u.hostname.replace(/^\[|\]$/g, "");
  if (isIP(host) || !host.includes(".") || /\.(local|internal|localhost)$/i.test(host)) return undefined;
  const addrs = await lookup(host, { all: true }).catch(() => []);
  if (!addrs.length || addrs.some((a) => privateIp(a.address))) return undefined;
  return u;
}

export type Fetched = { bytes: Uint8Array; type: string; url: string };

/** Fetch one public link, following up to 3 redirects (each checked again), capped at maxBytes. */
export async function safeFetch(raw: string, { maxBytes = 8 * 1024 * 1024, timeoutMs = 15000, accept = "*/*" } = {}): Promise<Fetched | { error: string }> {
  let url = raw;
  for (let hop = 0; hop < 4; hop++) {
    const u = await safeUrl(url);
    if (!u) return { error: "This link can't be opened. Use a full https:// link to a public page." };
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), timeoutMs);
    try {
      const r = await fetch(u, { redirect: "manual", signal: ctl.signal, headers: { "user-agent": "Mozilla/5.0 (compatible; GovtJobsReader/1.0)", accept, "accept-language": "en-IN,en;q=0.9" } });
      if (r.status >= 300 && r.status < 400 && r.headers.get("location")) { url = new URL(r.headers.get("location")!, u).toString(); continue; }
      if (!r.ok) return { error: `The site didn't let us read this link (${r.status}).` };
      const reader = r.body?.getReader();
      if (!reader) return { error: "The link was empty." };
      const chunks: Uint8Array[] = [];
      let size = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.length;
        if (size > maxBytes) { await reader.cancel(); return { error: "This file is too big to read." }; }
        chunks.push(value);
      }
      return { bytes: new Uint8Array(Buffer.concat(chunks)), type: r.headers.get("content-type") ?? "", url: u.toString() };
    } catch {
      return { error: "The site took too long to answer." };
    } finally {
      clearTimeout(t);
    }
  }
  return { error: "This link redirects too many times." };
}

const isPdf = (b: Uint8Array) => b.length > 4 && String.fromCharCode(...b.slice(0, 5)) === "%PDF-";

/** Text of a PDF (first 8 pages), line by line. "" for a scanned PDF with no text. */
export async function pdfText(bytes: Uint8Array): Promise<string> {
  const pdf = await getDocumentProxy(bytes);
  const pieces: TextPiece[] = [];
  for (let n = 1; n <= Math.min(pdf.numPages, 8); n++) {
    const tc = await (await pdf.getPage(n)).getTextContent();
    for (const it of tc.items) {
      if (!("str" in it)) continue;
      pieces.push({ str: it.str, x: it.transform[4], y: it.transform[5], w: it.width, h: it.height || Math.abs(it.transform[3]), page: n });
    }
  }
  return piecesToLines(pieces).join("\n");
}

/** Readable text of a fetched page or PDF, plus the page's own title when it has one. */
export async function docText(f: Fetched): Promise<{ text: string; title: string; pdf: boolean }> {
  if (isPdf(f.bytes)) return { text: await pdfText(f.bytes).catch(() => ""), title: "", pdf: true };
  const html = new TextDecoder().decode(f.bytes);
  const h1 = /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(html)?.[1]?.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim() ?? "";
  return { text: pageText(html), title: h1.length >= 10 && h1.length <= 160 ? h1 : "", pdf: false };
}
