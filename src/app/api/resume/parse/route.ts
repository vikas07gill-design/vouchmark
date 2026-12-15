import { getDocumentProxy } from "unpdf";
import { currentSession, fail, json } from "@/server/api";
import { parseResumeText, piecesToLines, type TextPiece } from "@/lib/resumeParse";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const MAX_BYTES = 5 * 1024 * 1024;

/** Reads a resume PDF and returns the fields it found. The file is only read, never stored. */
export async function POST(req: Request) {
  const s = await currentSession();
  if (!s || (!s.id && !s.email && !s.phone)) return fail("Log in first.", 401);
  if (s.role && s.role !== "candidate") return fail("Only job seekers can import a resume.", 403);
  const form = await req.formData().catch(() => undefined);
  const file = form?.get("file");
  if (!(file instanceof Blob)) return fail("Choose a PDF file.");
  if (file.size > MAX_BYTES) return fail("This PDF is over 5 MB. Please upload a smaller file.");
  const buf = new Uint8Array(await file.arrayBuffer());
  if (String.fromCharCode(...buf.slice(0, 5)) !== "%PDF-") return fail("This is not a PDF. Upload your resume as a PDF file.");
  try {
    const pdf = await getDocumentProxy(buf);
    const pieces: TextPiece[] = [];
    for (let n = 1; n <= Math.min(pdf.numPages, 6); n++) {
      const page = await pdf.getPage(n);
      const tc = await page.getTextContent();
      for (const it of tc.items) {
        if (!("str" in it)) continue;
        pieces.push({ str: it.str, x: it.transform[4], y: it.transform[5], w: it.width, h: it.height || Math.abs(it.transform[3]), page: n });
      }
    }
    const lines = piecesToLines(pieces);
    if (lines.join("").replace(/\s/g, "").length < 40)
      return fail("We could not read any text in this PDF. It looks like a scanned photo. Please fill in your details by hand, or upload a PDF saved from Word or Google Docs.");
    return json({ ok: true, parsed: parseResumeText(lines) });
  } catch (e) {
    console.error("resume parse failed", e);
    return fail("We could not open this PDF. If it has a password, remove it and try again.");
  }
}
