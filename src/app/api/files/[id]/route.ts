import { NextResponse } from "next/server";
import { currentSession, fail, json } from "@/server/api";
import { backend, loadState } from "@/server/storage";
import { unlockActive } from "@/lib/engine";
import { companyCanSeeDoc } from "@/lib/privacy";
import { todayISO } from "@/lib/format";

const MAX = 3 * 1024 * 1024;
/** Per job seeker, so one account can't fill the database. */
const MAX_FILES = 40, MAX_TOTAL = 40 * 1024 * 1024;
const TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
const okId = (id: string) => /^[\w-]{4,64}$/.test(id);

// Who may open a document: the owner, the job seeker it belongs to, an employer who
// unlocked that job seeker, and anyone for the profile photo on the public resume.
async function canRead(id: string, candidateId: string): Promise<boolean> {
  const s = await currentSession();
  if (s?.role === "owner") return true;
  if (s?.role === "candidate" && s.id === candidateId) return true;
  const db = await loadState();
  const c = db.candidates.find((x) => x.id === candidateId);
  if (c?.resume?.photoDocId === id && c.resume.docs[id]?.kind === "photo") return true;
  if (s?.role === "company" && s.id && c) {
    const today = todayISO();
    const m = Object.values(c.resume?.docs ?? {}).find((x) => x.id === id);
    if (!m) return false;
    const open = unlockActive(db.shortlist.find((x) => x.companyId === s.id && x.candidateId === candidateId), today);
    return companyCanSeeDoc(c, m, s.id, open, today);
  }
  return false;
}

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!okId(id)) return fail("Not found", 404);
  const f = await (await backend()).getFile(id);
  if (!f || !(await canRead(id, f.candidateId))) return fail("Not found", 404);
  return new NextResponse(new Uint8Array(f.data), { headers: { "content-type": f.mime, "cache-control": "private, max-age=3600", "x-content-type-options": "nosniff", "content-disposition": "inline" } });
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = await currentSession();
  if (s?.role !== "candidate" || !s.id) return fail("Log in as a job seeker.", 403);
  if (!okId(id)) return fail("Bad id");
  const mime = (req.headers.get("content-type") ?? "").split(";")[0];
  if (!TYPES.includes(mime)) return fail("Only PDF, JPG, PNG or WebP files.");
  const data = Buffer.from(await req.arrayBuffer());
  if (data.length > MAX) return fail("File is too large.", 413);
  const b = await backend();
  const old = await b.getFile(id);
  if (old && old.candidateId !== s.id) return fail("Not allowed", 403);
  // A document our team has checked can't be replaced under the same tick: upload it as a new document.
  {
    const me = (await loadState()).candidates.find((c) => c.id === s.id);
    if (Object.values(me?.resume?.docs ?? {}).some((m) => m.id === id && m.verified)) return fail("This document is already verified. Upload a new one instead.", 409);
  }
  const others = (await b.filesOf(s.id)).filter((f) => f.id !== id);
  if (others.length >= MAX_FILES || others.reduce((n, f) => n + f.size, 0) + data.length > MAX_TOTAL)
    return fail("You have reached the document limit. Delete old documents you don't need and try again.", 413);
  await b.putFile({ id, candidateId: s.id, mime, size: data.length, data });
  return json({ ok: true });
}

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = await currentSession();
  const b = await backend();
  const f = okId(id) ? await b.getFile(id) : undefined;
  if (!f) return json({ ok: true });
  if (s?.role !== "owner" && !(s?.role === "candidate" && s.id === f.candidateId)) return fail("Not allowed", 403);
  await b.delFile(id);
  return json({ ok: true });
}
