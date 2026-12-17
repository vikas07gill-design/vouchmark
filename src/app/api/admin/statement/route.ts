import { getDocumentProxy } from "unpdf";
import { currentSession, fail, json, viewFor } from "@/server/api";
import { matchStatement } from "@/server/payments";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const MAX_BYTES = 10 * 1024 * 1024;

/**
 * Owner uploads a bank statement (PDF, CSV or text). Every UPI payment whose reference number
 * shows up next to the right amount opens at once. The file is only read, never stored.
 */
export async function POST(req: Request) {
  const s = await currentSession();
  if (s?.role !== "owner") return fail("Owner only.", 403);
  const form = await req.formData().catch(() => undefined);
  const file = form?.get("file");
  const password = form?.get("password");
  if (!(file instanceof Blob)) return fail("Choose your bank statement file.");
  if (file.size > MAX_BYTES) return fail("This file is over 10 MB.");
  const buf = new Uint8Array(await file.arrayBuffer());
  let text = "";
  if (String.fromCharCode(...buf.slice(0, 5)) === "%PDF-") {
    try {
      const pdf = await getDocumentProxy(buf, typeof password === "string" && password ? { password } : {});
      for (let n = 1; n <= Math.min(pdf.numPages, 60); n++) {
        const tc = await (await pdf.getPage(n)).getTextContent();
        let lastY: number | undefined;
        for (const it of tc.items) {
          if (!("str" in it)) continue;
          const y = it.transform[5];
          text += (lastY !== undefined && Math.abs(y - lastY) > 2 ? "\n" : " ") + it.str;
          lastY = y;
        }
        text += "\n";
      }
    } catch (e) {
      const msg = String((e as Error)?.name ?? "") + String((e as Error)?.message ?? "");
      if (/password/i.test(msg)) return fail(typeof password === "string" && password ? "That password didn't open the PDF." : "This PDF has a password. Type it in the password box and upload again.");
      console.error("statement read failed", e);
      return fail("We could not open this PDF.");
    }
  } else if (buf.slice(0, 4).every((b, i) => b === [0x50, 0x4b, 0x03, 0x04][i]) || buf.slice(0, 4).every((b, i) => b === [0xd0, 0xcf, 0x11, 0xe0][i])) {
    return fail("Excel files can't be read yet. Download the statement as PDF or CSV from your bank, or open it in Excel and Save As CSV.");
  } else {
    text = new TextDecoder().decode(buf);
  }
  if (text.replace(/\s/g, "").length < 20) return fail("No text found in this file. If it is a scanned photo, download the statement again from net banking as PDF or CSV.");
  const result = await matchStatement(text);
  return json({ ok: true, result, view: await viewFor(s) });
}
