import { DEFAULT_JOINING_FEE, DEFAULT_MONEY_OFFERS, DEFAULT_TAX, type JoiningFee, type MoneyOffer, type PlanCoupon, type TaxSetting } from "@/lib/config";
// Storage for the platform. Uses MySQL when DB_NAME/DB_USER/DB_PASSWORD are set
// (Hostinger → Databases), otherwise a local folder (for development only).
import { promises as fs } from "fs";
import path from "path";
import type { CourseMedia, DbState } from "@/lib/types";
import { SEED_STATE } from "@/lib/seed";

type Kind = "candidates" | "companies" | "requirements" | "hirings" | "shortlist" | "payments" | "seminars" | "enrollments";
const KINDS: Kind[] = ["candidates", "companies", "requirements", "hirings", "shortlist", "payments", "seminars", "enrollments"];
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const keyOf = (k: Kind, e: any): string =>
  k === "shortlist" ? `${e.companyId}:${e.candidateId}` : k === "enrollments" ? `${e.candidateId}:${e.courseId}` : String(e.id);

export type StoredFile = { id: string; candidateId: string; mime: string; size: number; data: Buffer };

interface Backend {
  name: "mysql" | "file";
  init(): Promise<void>;
  lock<T>(fn: () => Promise<T>): Promise<T>;
  all(kinds: string[]): Promise<{ kind: string; id: string; data: string }[]>;
  get(kind: string, id: string): Promise<string | undefined>;
  put(rows: { kind: string; id: string; data: string }[]): Promise<void>;
  del(rows: { kind: string; id: string }[]): Promise<void>;
  putFile(f: StoredFile): Promise<void>;
  getFile(id: string): Promise<StoredFile | undefined>;
  delFile(id: string): Promise<void>;
  delAllFiles(): Promise<void>;
  /** Every stored record, for backups. */
  everyDoc(): Promise<{ kind: string; id: string; data: string }[]>;
  fileList(): Promise<{ id: string; size: number }[]>;
  /** One job seeker's stored files. */
  filesOf(candidateId: string): Promise<{ id: string; size: number }[]>;
  /** Space used by the database in bytes (MySQL only). */
  usedBytes(): Promise<number | undefined>;
  /** Restore staging: documents are written aside first and only swapped in by commitRestore. */
  clearStage(): Promise<void>;
  stageFile(f: StoredFile): Promise<void>;
  /** Swap every record (except the kinds in `keep`) and every document for the staged backup, as one step. */
  commitRestore(rows: { kind: string; id: string; data: string }[], keep: string[]): Promise<void>;
}

// In-process queue so two requests in the same server never interleave a write.
let queue: Promise<unknown> = Promise.resolve();
const serial = <T>(fn: () => Promise<T>): Promise<T> => {
  const run = queue.then(fn, fn);
  queue = run.catch(() => {});
  return run;
};

// ---------- MySQL ----------
function mysqlBackend(): Backend {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const mysql = require("mysql2/promise") as typeof import("mysql2/promise");
  const pool = mysql.createPool({
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    connectionLimit: 5,
    charset: "utf8mb4",
    // Local MySQL 8 test servers only; Hostinger doesn't need this.
    ...(process.env.DB_LOCAL_TEST === "1" ? { allowPublicKeyRetrieval: true } : {}),
  });
  return {
    name: "mysql",
    async init() {
      await pool.query(`CREATE TABLE IF NOT EXISTS docs (
        kind VARCHAR(24) NOT NULL, id VARCHAR(128) NOT NULL, data LONGTEXT NOT NULL,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (kind, id)) CHARACTER SET utf8mb4`);
      await pool.query(`CREATE TABLE IF NOT EXISTS files (
        id VARCHAR(64) NOT NULL PRIMARY KEY, candidate_id VARCHAR(64) NOT NULL, mime VARCHAR(100) NOT NULL,
        size INT NOT NULL, data LONGBLOB NOT NULL, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP)`);
    },
    async lock(fn) {
      return serial(async () => {
        const conn = await pool.getConnection();
        try {
          const [r] = await conn.query("SELECT GET_LOCK('gf_state', 15) AS ok");
          if (!(r as { ok: number }[])[0]?.ok) throw new Error("Busy, try again.");
          try { return await fn(); } finally { await conn.query("SELECT RELEASE_LOCK('gf_state')"); }
        } finally { conn.release(); }
      });
    },
    async all(kinds) {
      const [rows] = await pool.query("SELECT kind, id, data FROM docs WHERE kind IN (?)", [kinds]);
      return rows as { kind: string; id: string; data: string }[];
    },
    async get(kind, id) {
      const [rows] = await pool.query("SELECT data FROM docs WHERE kind = ? AND id = ?", [kind, id]);
      return (rows as { data: string }[])[0]?.data;
    },
    async put(rows) {
      for (let i = 0; i < rows.length; i += 200) {
        const part = rows.slice(i, i + 200);
        await pool.query("INSERT INTO docs (kind, id, data) VALUES ? ON DUPLICATE KEY UPDATE data = VALUES(data)", [part.map((r) => [r.kind, r.id, r.data])]);
      }
    },
    async del(rows) {
      for (const r of rows) await pool.query("DELETE FROM docs WHERE kind = ? AND id = ?", [r.kind, r.id]);
    },
    async putFile(f) {
      await pool.query("REPLACE INTO files (id, candidate_id, mime, size, data) VALUES (?, ?, ?, ?, ?)", [f.id, f.candidateId, f.mime, f.size, f.data]);
    },
    async getFile(id) {
      const [rows] = await pool.query("SELECT id, candidate_id AS candidateId, mime, size, data FROM files WHERE id = ?", [id]);
      return (rows as StoredFile[])[0];
    },
    async delFile(id) {
      await pool.query("DELETE FROM files WHERE id = ?", [id]);
    },
    async delAllFiles() {
      await pool.query("DELETE FROM files");
    },
    async everyDoc() {
      const [rows] = await pool.query("SELECT kind, id, data FROM docs");
      return rows as { kind: string; id: string; data: string }[];
    },
    async fileList() {
      const [rows] = await pool.query("SELECT id, size FROM files");
      return rows as { id: string; size: number }[];
    },
    async filesOf(candidateId) {
      const [rows] = await pool.query("SELECT id, size FROM files WHERE candidate_id = ?", [candidateId]);
      return rows as { id: string; size: number }[];
    },
    async usedBytes() {
      const [rows] = await pool.query("SELECT SUM(data_length + index_length) AS n FROM information_schema.tables WHERE table_schema = DATABASE()");
      // MySQL caches table sizes for up to a day, so also count the stored bytes directly.
      const [own] = await pool.query("SELECT (SELECT COALESCE(SUM(LENGTH(data)), 0) FROM docs) + (SELECT COALESCE(SUM(size), 0) FROM files) AS n");
      const n = Math.max(Number((rows as { n: number | string | null }[])[0]?.n ?? 0), Number((own as { n: number | string }[])[0]?.n ?? 0));
      return Number.isFinite(n) ? n : undefined;
    },
    async clearStage() {
      await pool.query("CREATE TABLE IF NOT EXISTS files_restore LIKE files");
      await pool.query("DELETE FROM files_restore");
    },
    async stageFile(f) {
      await pool.query("REPLACE INTO files_restore (id, candidate_id, mime, size, data) VALUES (?, ?, ?, ?, ?)", [f.id, f.candidateId, f.mime, f.size, f.data]);
    },
    async commitRestore(rows, keep) {
      const conn = await pool.getConnection();
      try {
        await conn.beginTransaction();
        await conn.query("DELETE FROM docs WHERE kind NOT IN (?)", [keep]);
        for (let i = 0; i < rows.length; i += 200) {
          const part = rows.slice(i, i + 200);
          await conn.query("INSERT INTO docs (kind, id, data) VALUES ? ON DUPLICATE KEY UPDATE data = VALUES(data)", [part.map((r) => [r.kind, r.id, r.data])]);
        }
        await conn.query("DELETE FROM files");
        await conn.query("INSERT INTO files (id, candidate_id, mime, size, data, created_at) SELECT id, candidate_id, mime, size, data, created_at FROM files_restore");
        await conn.commit();
      } catch (e) {
        await conn.rollback().catch(() => {});
        throw e;
      } finally { conn.release(); }
      await pool.query("DELETE FROM files_restore");
    },
  };
}

// ---------- Local folder (development) ----------
function fileBackend(): Backend {
  const dir = process.env.DATA_DIR || path.join(process.cwd(), ".data");
  const docsPath = path.join(dir, "docs.json");
  let cache: Record<string, string> | undefined;
  const load = async () => {
    if (cache) return cache;
    try { cache = JSON.parse(await fs.readFile(docsPath, "utf8")); } catch { cache = {}; }
    return cache!;
  };
  const flush = async () => {
    await fs.mkdir(dir, { recursive: true });
    const tmp = `${docsPath}.${process.pid}.${Math.random().toString(36).slice(2)}.tmp`; // unique, so two writes never clash
    await fs.writeFile(tmp, JSON.stringify(cache));
    await fs.rename(tmp, docsPath);
  };
  const safe = (id: string) => id.replace(/[^\w-]/g, "_");
  let stage: Record<string, string> = {};
  return {
    name: "file",
    async init() { await fs.mkdir(path.join(dir, "files"), { recursive: true }); },
    lock: (fn) => serial(fn),
    async all(kinds) {
      const c = await load();
      return Object.entries(c).flatMap(([k, data]) => {
        const i = k.indexOf("|");
        const kind = k.slice(0, i);
        return kinds.includes(kind) ? [{ kind, id: k.slice(i + 1), data }] : [];
      });
    },
    async get(kind, id) { return (await load())[`${kind}|${id}`]; },
    async put(rows) { const c = await load(); for (const r of rows) c[`${r.kind}|${r.id}`] = r.data; await flush(); },
    async del(rows) { const c = await load(); for (const r of rows) delete c[`${r.kind}|${r.id}`]; await flush(); },
    async putFile(f) {
      await fs.writeFile(path.join(dir, "files", safe(f.id)), f.data);
      await this.put([{ kind: "file", id: f.id, data: JSON.stringify({ candidateId: f.candidateId, mime: f.mime, size: f.size }) }]);
    },
    async getFile(id) {
      const meta = await this.get("file", id);
      if (!meta) return undefined;
      const m = JSON.parse(meta);
      return { id, ...m, data: await fs.readFile(path.join(dir, "files", safe(id))) };
    },
    async delFile(id) {
      await fs.rm(path.join(dir, "files", safe(id)), { force: true });
      await this.del([{ kind: "file", id }]);
    },
    async delAllFiles() {
      await fs.rm(path.join(dir, "files"), { recursive: true, force: true });
      await fs.mkdir(path.join(dir, "files"), { recursive: true });
      await this.del((await this.all(["file"])).map((r) => ({ kind: r.kind, id: r.id })));
    },
    async everyDoc() {
      const c = await load();
      return Object.entries(c).flatMap(([k, data]) => {
        const i = k.indexOf("|");
        const kind = k.slice(0, i);
        return kind === "file" ? [] : [{ kind, id: k.slice(i + 1), data }];
      });
    },
    async fileList() {
      return (await this.all(["file"])).map((r) => ({ id: r.id, size: Number(JSON.parse(r.data).size) || 0 }));
    },
    async filesOf(candidateId) {
      return (await this.all(["file"])).map((r) => ({ id: r.id, ...JSON.parse(r.data) })).filter((m) => m.candidateId === candidateId).map((m) => ({ id: m.id, size: Number(m.size) || 0 }));
    },
    async usedBytes() { return undefined; },
    async clearStage() {
      await fs.rm(path.join(dir, "restore"), { recursive: true, force: true });
      await fs.mkdir(path.join(dir, "restore"), { recursive: true });
      stage = {};
    },
    async stageFile(f) {
      await fs.writeFile(path.join(dir, "restore", safe(f.id)), f.data);
      stage[f.id] = JSON.stringify({ candidateId: f.candidateId, mime: f.mime, size: f.size });
    },
    async commitRestore(rows, keep) {
      const c = await load();
      for (const k of Object.keys(c)) { const kind = k.slice(0, k.indexOf("|")); if (!keep.includes(kind)) delete c[k]; }
      for (const r of rows) c[`${r.kind}|${r.id}`] = r.data;
      for (const [id, meta] of Object.entries(stage)) c[`file|${id}`] = meta;
      await fs.rm(path.join(dir, "files"), { recursive: true, force: true });
      await fs.rename(path.join(dir, "restore"), path.join(dir, "files"));
      await flush();
      stage = {};
    },
  };
}

const g = globalThis as unknown as { __gfBackend?: Promise<Backend> };
export function backend(): Promise<Backend> {
  if (!g.__gfBackend) {
    const hasDb = !!(process.env.DB_NAME && process.env.DB_USER && process.env.DB_PASSWORD);
    // On the live server, never quietly fall back to a temporary folder: if the database
    // settings go missing (e.g. while editing environment variables), sign-ups would land
    // in a folder that the next deploy wipes. Fail loudly instead; /api/health shows it.
    if (!hasDb && process.env.NODE_ENV === "production" && process.env.NEXT_PHASE !== "phase-production-build" && process.env.ALLOW_FILE_STORAGE !== "1") {
      return Promise.reject(Object.assign(new Error("Database settings (DB_NAME, DB_USER, DB_PASSWORD) are missing."), { code: "NO_DATABASE" }));
    }
    const b = hasDb ? mysqlBackend() : fileBackend();
    g.__gfBackend = b.init().then(() => b);
    g.__gfBackend.catch(() => { g.__gfBackend = undefined; });
  }
  return g.__gfBackend;
}

// ---------- Whole-state helpers ----------
type Order = Record<string, string[]>;

export async function loadState(): Promise<DbState> {
  const b = await backend();
  const meta = await b.get("meta", "state");
  if (!meta) {
    // First start: fill with the sample data.
    const seed: DbState = { ...SEED_STATE, session: undefined, myCandidateId: undefined };
    await b.lock(async () => {
      if (await b.get("meta", "state")) return;
      await writeDiff(b, undefined, seed);
      // Demo mode starts on, unless the owner already chose a mode.
      if ((await b.get("setting", "demo_mode")) === undefined) await b.put([{ kind: "setting", id: "demo_mode", data: "true" }]);
    });
    return loadState();
  }
  const rows = await b.all([...KINDS, "meta"]);
  const order: Order = JSON.parse(rows.find((r) => r.kind === "meta" && r.id === "order")?.data ?? "{}");
  const byKind: Record<string, Map<string, unknown>> = {};
  for (const r of rows) (byKind[r.kind] ??= new Map()).set(r.id, JSON.parse(r.data));
  const out = { version: JSON.parse(meta).version } as DbState;
  for (const k of KINDS) {
    const m = byKind[k] ?? new Map();
    const ids = (order[k] ?? []).filter((id) => m.has(id));
    const rest = [...m.keys()].filter((id) => !ids.includes(id));
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (out as any)[k] = [...ids, ...rest].map((id) => m.get(id));
  }
  return out;
}

async function writeDiff(b: Backend, prev: DbState | undefined, next: DbState) {
  const put: { kind: string; id: string; data: string }[] = [];
  const del: { kind: string; id: string }[] = [];
  const order: Order = {};
  for (const k of KINDS) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const before = new Map<string, string>(((prev?.[k] ?? []) as any[]).map((e) => [keyOf(k, e), JSON.stringify(e)]));
    const ids: string[] = [];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    for (const e of next[k] as any[]) {
      const id = keyOf(k, e);
      if (ids.includes(id)) throw new Error(`Duplicate ${k} id`);
      ids.push(id);
      const data = JSON.stringify(e);
      if (before.get(id) !== data) put.push({ kind: k, id, data });
      before.delete(id);
    }
    for (const id of before.keys()) del.push({ kind: k, id });
    order[k] = ids;
  }
  put.push({ kind: "meta", id: "order", data: JSON.stringify(order) });
  put.push({ kind: "meta", id: "state", data: JSON.stringify({ version: next.version }) });
  await b.put(put);
  if (del.length) await b.del(del);
}

/** Load, change and save the data as one step, so two people never overwrite each other. */
export async function mutate<T>(fn: (d: DbState) => { db: DbState; value?: T } | Promise<{ db: DbState; value?: T }>): Promise<{ db: DbState; value?: T }> {
  const b = await backend();
  await loadState(); // make sure it's seeded
  return b.lock(async () => {
    const prev = await loadState();
    const res = await fn(prev);
    if (res.db !== prev) await writeDiff(b, prev, res.db);
    return res;
  });
}

export async function resetToSample() {
  const b = await backend();
  await b.lock(async () => {
    const prev = await loadState();
    await writeDiff(b, prev, { ...SEED_STATE, session: undefined, myCandidateId: undefined });
  });
}

/**
 * Go-live clean-up: removes every candidate, company, job, hiring, payment, course batch,
 * uploaded file, reminder and email log entry, UPI payment request, and non-owner login. Settings (joining fee, demo mode) stay.
 */
export async function clearAllData() {
  const b = await backend();
  await b.lock(async () => {
    const prev = await loadState();
    const empty: DbState = { version: prev.version, requirements: [], candidates: [], shortlist: [], hirings: [], companies: [], payments: [], seminars: [], enrollments: [] };
    await writeDiff(b, prev, empty);
    await b.delAllFiles();
    const extra = await b.all(["session", "otp", "reminder", "emaillog", "payreq"]);
    const drop = extra.filter((r) => r.kind !== "session" || (() => { try { return JSON.parse(r.data).role !== "owner"; } catch { return true; } })());
    if (drop.length) await b.del(drop.map((r) => ({ kind: r.kind, id: r.id })));
  });
}

// ---------- small key/value records (settings, sessions, codes) ----------
export async function getRecord<T>(kind: string, id: string): Promise<T | undefined> {
  const v = await (await backend()).get(kind, id);
  return v === undefined ? undefined : (JSON.parse(v) as T);
}
export async function setRecord(kind: string, id: string, value: unknown) {
  await (await backend()).put([{ kind, id, data: JSON.stringify(value) }]);
}
/** Run a short check-then-write step while nobody else changes data. Don't call mutate inside. */
export async function withLock<T>(fn: () => Promise<T>): Promise<T> {
  return (await backend()).lock(fn);
}
export async function listRecords<T>(kind: string): Promise<T[]> {
  return (await (await backend()).all([kind])).map((r) => JSON.parse(r.data) as T);
}
export async function delRecord(kind: string, id: string) {
  await (await backend()).del([{ kind, id }]);
}

export async function demoMode(): Promise<boolean> {
  return (await getRecord<boolean>("setting", "demo_mode")) ?? true;
}
/** Where the owner's joining fee is kept. A new key since the 5% decision (22 December 2026), so the older saved 7.33% no longer applies. */
export const JOINING_FEE_KEY = "joining_fee_2";
export async function joiningFeeRule(): Promise<JoiningFee> {
  const v = await getRecord<JoiningFee>("setting", JOINING_FEE_KEY);
  return v && (v.mode === "pct" || v.mode === "fixed") ? { ...DEFAULT_JOINING_FEE, ...v } : DEFAULT_JOINING_FEE;
}
/** Owner's GST setting (off until the business is registered). */
export async function taxSetting(): Promise<TaxSetting> {
  return { ...DEFAULT_TAX, ...((await getRecord<TaxSetting>("setting", "tax")) ?? {}) };
}
/** Owner's discount codes. */
export async function planCoupons(): Promise<PlanCoupon[]> {
  return (await getRecord<PlanCoupon[]>("setting", "plan_coupons")) ?? [];
}
/** Money offers: the defaults, with whatever the owner has saved on top. */
export async function moneyOffers(): Promise<MoneyOffer[]> {
  const saved = (await getRecord<MoneyOffer[]>("setting", "money_offers")) ?? [];
  return DEFAULT_MONEY_OFFERS.map((o) => ({ ...o, ...(saved.find((x) => x.id === o.id) ?? {}), id: o.id }));
}
/** Add one click to an offer's counter, inside the storage lock so two clicks at once both count. */
export async function countOfferClick(id: string) {
  const b = await backend();
  await b.lock(async () => {
    const v = await b.get("setting", "offer_clicks");
    const clicks = v ? (JSON.parse(v) as Record<string, number>) : {};
    await b.put([{ kind: "setting", id: "offer_clicks", data: JSON.stringify({ ...clicks, [id]: (clicks[id] ?? 0) + 1 }) }]);
  });
}
export async function offerClicks(): Promise<Record<string, number>> {
  return (await getRecord<Record<string, number>>("setting", "offer_clicks")) ?? {};
}
/** Owner's YouTube video ids for course lessons. */
export async function courseMedia(): Promise<CourseMedia> {
  return (await getRecord<CourseMedia>("setting", "course_media")) ?? {};
}
export const storageName = async () => (await backend()).name;
