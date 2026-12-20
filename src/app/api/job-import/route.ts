import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { currentSession, fail, json } from "@/server/api";
import { fromJobPosting, fromText, jobPostingIn, pageText } from "@/lib/jobImport";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MAX_BYTES = 2 * 1024 * 1024;

/** Private, loopback and other non-public addresses: never fetched, so a link can't reach our own server. */
function privateIp(ip: string) {
  if (isIP(ip) === 6) {
    const v = ip.toLowerCase();
    if (v.startsWith("::ffff:")) return privateIp(v.slice(7));
    return v === "::" || v === "::1" || v.startsWith("fc") || v.startsWith("fd") || v.startsWith("fe8") || v.startsWith("fe9") || v.startsWith("fea") || v.startsWith("feb");
  }
  const [a, b] = ip.split(".").map(Number);
  return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224;
}

async function safeUrl(raw: string) {
  let u: URL;
  try { u = new URL(raw); } catch { return undefined; }
  if (u.protocol !== "https:" || u.username || u.password || (u.port && u.port !== "443")) return undefined;
  const host = u.hostname.replace(/^\[|\]$/g, "");
  if (isIP(host) || !host.includes(".") || /\.(local|internal|localhost)$/i.test(host)) return undefined;
  const addrs = await lookup(host, { all: true }).catch(() => []);
  if (!addrs.length || addrs.some((a) => privateIp(a.address))) return undefined;
  return u;
}

/** Fetch one public https page, following at most 3 redirects (each checked again). */
async function fetchPage(raw: string): Promise<{ html: string } | { error: string }> {
  let url = raw;
  for (let hop = 0; hop < 4; hop++) {
    const u = await safeUrl(url);
    if (!u) return { error: "This link can't be opened. Paste a full https:// link to your job, or paste the job text instead." };
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 12000);
    try {
      const r = await fetch(u, {
        redirect: "manual", signal: ctl.signal,
        headers: { "user-agent": "Mozilla/5.0 (compatible; JobImport/1.0)", accept: "text/html,application/xhtml+xml", "accept-language": "en-IN,en;q=0.9" },
      });
      if (r.status >= 300 && r.status < 400 && r.headers.get("location")) { url = new URL(r.headers.get("location")!, u).toString(); continue; }
      if (!r.ok) return { error: `The job site didn't let us read this page (${r.status}). Open your job, copy all its text and paste it below instead.` };
      if (!/html|xml|text/i.test(r.headers.get("content-type") ?? "")) return { error: "This link isn't a web page. Paste the job text instead." };
      const reader = r.body?.getReader();
      if (!reader) return { error: "The page was empty." };
      const chunks: Uint8Array[] = [];
      let size = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.length;
        if (size > MAX_BYTES) { await reader.cancel(); break; }
        chunks.push(value);
      }
      return { html: new TextDecoder().decode(Buffer.concat(chunks)) };
    } catch {
      return { error: "The job site took too long to answer. Paste the job text instead." };
    } finally {
      clearTimeout(t);
    }
  }
  return { error: "This link redirects too many times. Paste the job text instead." };
}

/** Employers: fill the Post a job form from a link to their own job ad, or from its text. Nothing is saved. */
export async function POST(req: Request) {
  const s = await currentSession();
  if (s?.role !== "company" || !s.id) return fail("Log in as an employer first.", 401);
  const b = (await req.json().catch(() => ({}))) as { url?: unknown; text?: unknown };
  const text = typeof b.text === "string" ? b.text.trim().slice(0, 20000) : "";
  const url = typeof b.url === "string" ? b.url.trim().slice(0, 1000) : "";
  if (text) {
    if (text.length < 30) return fail("Paste the whole job text: title, location, salary and duties.");
    return json({ ok: true, job: fromText(text), from: "text" });
  }
  if (!url) return fail("Paste a link to your job or its text.");
  const page = await fetchPage(/^https?:\/\//i.test(url) ? url.replace(/^http:/i, "https:") : `https://${url}`);
  if ("error" in page) return fail(page.error);
  const posting = jobPostingIn(page.html);
  if (posting) return json({ ok: true, job: fromJobPosting(posting), from: "link" });
  const plain = pageText(page.html);
  const job = fromText(plain);
  if (!job.role && !job.city && job.details.length < 2)
    return fail("We couldn't find a job on this page (the site may need a login). Open your job, copy all its text and paste it below instead.");
  return json({ ok: true, job, from: "page" });
}
