// Full backup and restore of the platform: every record plus every uploaded document.
// Format: one JSON object per line. Line 1 is a header, then one line per record,
// then one line per uploaded file (base64). Streamed, so big backups don't fill memory.
import { backend, getRecord, setRecord } from "./storage";

export const BACKUP_TYPE = "careerchinta-backup";
/** Logins and one-time codes are never backed up or restored. */
const SKIP = ["session", "otp"];

type Header = { type: string; version: number; createdAt: string; docs: number; files: number; fileBytes: number };
type DocLine = { t: "doc"; kind: string; id: string; data: string };
type FileLine = { t: "file"; id: string; candidateId: string; mime: string; size: number; b64: string };

export type BackupStatus = {
  storage: "mysql" | "file";
  usedBytes?: number;
  docs: number;
  files: number;
  fileBytes: number;
  lastBackupAt?: string;
  lastRestoreAt?: string;
};

export async function backupStatus(): Promise<BackupStatus> {
  const b = await backend();
  const [docs, files, used] = await Promise.all([b.everyDoc(), b.fileList(), b.usedBytes().catch(() => undefined)]);
  return {
    storage: b.name,
    usedBytes: used,
    docs: docs.filter((d) => !SKIP.includes(d.kind)).length,
    files: files.length,
    fileBytes: files.reduce((a, f) => a + (Number(f.size) || 0), 0),
    lastBackupAt: await getRecord<string>("setting", "last_backup_at"),
    lastRestoreAt: await getRecord<string>("setting", "last_restore_at"),
  };
}

/** A stream of the whole backup. Records the time once the last line is sent. */
export function backupStream(): ReadableStream<Uint8Array> {
  const enc = new TextEncoder();
  const line = (v: unknown) => enc.encode(JSON.stringify(v) + "\n");
  let step: AsyncGenerator<Uint8Array> | undefined;
  async function* lines(): AsyncGenerator<Uint8Array> {
    const b = await backend();
    const now = new Date().toISOString();
    const docs = (await b.everyDoc()).filter((d) => !SKIP.includes(d.kind) && !(d.kind === "setting" && d.id === "last_backup_at"));
    const files = await b.fileList();
    const header: Header = { type: BACKUP_TYPE, version: 1, createdAt: now, docs: docs.length, files: files.length, fileBytes: files.reduce((a, f) => a + (Number(f.size) || 0), 0) };
    yield line(header);
    for (const d of docs) yield line({ t: "doc", kind: d.kind, id: d.id, data: d.data } satisfies DocLine);
    for (const { id } of files) {
      const f = await b.getFile(id); // one at a time, so memory stays small
      if (f) yield line({ t: "file", id: f.id, candidateId: f.candidateId, mime: f.mime, size: f.size, b64: Buffer.from(f.data).toString("base64") } satisfies FileLine);
    }
    yield line({ t: "end" });
    await setRecord("setting", "last_backup_at", now);
  }
  return new ReadableStream<Uint8Array>({
    async pull(ctrl) {
      step ??= lines();
      try {
        const r = await step.next();
        if (r.done) ctrl.close(); else ctrl.enqueue(r.value);
      } catch (e) { ctrl.error(e); }
    },
    async cancel() { await step?.return(undefined); },
  });
}

async function* readLines(body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const reader = body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (value) buf += dec.decode(value, { stream: true });
    let i: number;
    while ((i = buf.indexOf("\n")) >= 0) {
      const l = buf.slice(0, i).trim();
      buf = buf.slice(i + 1);
      if (l) yield l;
    }
    if (done) break;
  }
  buf += dec.decode();
  if (buf.trim()) yield buf.trim();
}

/**
 * Puts a backup back. Nothing changes until the header and every record have been read
 * and checked. Records are swapped in one step; then each document is written, and
 * documents that are not in the backup are removed only after all of them are in.
 * Current logins stay, so the owner is not logged out.
 */
export async function restoreBackup(body: ReadableStream<Uint8Array>): Promise<{ docs: number; files: number }> {
  const it = readLines(body);
  const first = await it.next();
  let header: Header | undefined;
  try { header = first.done ? undefined : (JSON.parse(first.value) as Header); } catch { /* not JSON */ }
  if (!header || header.type !== BACKUP_TYPE || header.version !== 1) throw new Error("This is not a CareerChinta backup file.");

  // Note: no `for await ... break` here, because breaking would close the reader.
  const parse = <T>(l: string): T => { try { return JSON.parse(l) as T; } catch { throw new Error("The backup file is damaged or incomplete. Nothing was changed."); } };
  const docs: DocLine[] = [];
  let pending: string | undefined;
  for (let n = await it.next(); !n.done; n = await it.next()) {
    const v = parse<DocLine | FileLine | { t: "end" }>(n.value);
    if (v.t !== "doc") { pending = n.value; break; }
    if (typeof v.kind !== "string" || typeof v.id !== "string" || typeof v.data !== "string") throw new Error("The backup file is damaged.");
    if (!SKIP.includes(v.kind)) docs.push(v);
  }
  if (docs.length !== header.docs || !docs.some((d) => d.kind === "meta" && d.id === "state")) {
    throw new Error("The backup file is incomplete. Nothing was changed.");
  }

  const b = await backend();
  const lastBackup = await getRecord<string>("setting", "last_backup_at");
  await b.lock(() => b.replaceDocs(docs.map(({ kind, id, data }) => ({ kind, id, data })), SKIP));

  const keep = new Set<string>();
  let ended = false;
  const handle = async (l: string) => {
    let v: FileLine | { t: "end" };
    try { v = JSON.parse(l); } catch { throw new Error(`All records were restored, but the documents part of the file is damaged (${keep.size} of ${header.files} documents restored). Old documents were kept.`); }
    if (v.t === "end") { ended = true; return; }
    if (v.t !== "file" || !/^[\w-]{4,64}$/.test(v.id)) throw new Error("The backup file is damaged.");
    const data = Buffer.from(v.b64, "base64");
    await b.putFile({ id: v.id, candidateId: v.candidateId, mime: v.mime, size: data.length, data });
    keep.add(v.id);
  };
  if (lastBackup) await setRecord("setting", "last_backup_at", lastBackup);
  if (pending) await handle(pending);
  for (let n = await it.next(); !n.done; n = await it.next()) await handle(n.value);
  if (!ended || keep.size !== header.files) {
    throw new Error(`All records were restored, but only ${keep.size} of ${header.files} documents arrived. Old documents were kept. Try the restore again.`);
  }
  for (const f of await b.fileList()) if (!keep.has(f.id)) await b.delFile(f.id);
  await setRecord("setting", "last_restore_at", new Date().toISOString());
  return { docs: docs.length, files: keep.size };
}
