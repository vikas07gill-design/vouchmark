import { randomBytes } from "node:crypto";
import { KEEP_CLOSED_DAYS, cleanGovtJob, daysLeft, sortGovt, todayIST, type GovtJob } from "@/lib/govtJobs";
import { NIHFW_GOVT_JOB, STARTER_GOVT_JOBS } from "@/lib/govtStarter";
import { delRecord, getRecord, listRecords, setRecord, withLock } from "./storage";

const KIND = "govtjob";
export const newGovtId = () => randomBytes(6).toString("hex").slice(0, 8);

/** First run only: add the starter notices that are still open, so the page isn't empty. Never again after that. */
async function seedOnce() {
  if (await getRecord<boolean>("setting", "govt_seeded")) return;
  await withLock(async () => {
    if (await getRecord<boolean>("setting", "govt_seeded")) return;
    await setRecord("setting", "govt_seeded", true);
    if ((await listRecords<GovtJob>(KIND)).length) return;
    const now = new Date().toISOString();
    for (const s of STARTER_GOVT_JOBS) {
      if (s.lastDate < todayIST()) continue;
      const id = newGovtId();
      await setRecord(KIND, id, { ...s, id, featured: false, createdAt: now, updatedAt: now } satisfies GovtJob);
    }
  });
}

/** One more notice, added once. If the owner removes it, it stays removed. */
async function seedNihfwOnce() {
  if (await getRecord<boolean>("setting", "govt_seeded_nihfw")) return;
  await withLock(async () => {
    if (await getRecord<boolean>("setting", "govt_seeded_nihfw")) return;
    await setRecord("setting", "govt_seeded_nihfw", true);
    const known = (await listRecords<GovtJob>(KIND)).some((j) => /nihfw/i.test(`${j.title} ${j.applyUrl}`));
    if (known || NIHFW_GOVT_JOB.lastDate < todayIST()) return;
    const id = newGovtId();
    const now = new Date().toISOString();
    await setRecord(KIND, id, { ...NIHFW_GOVT_JOB, id, featured: false, createdAt: now, updatedAt: now } satisfies GovtJob);
  });
}

export async function allGovtJobs(): Promise<GovtJob[]> {
  await seedOnce();
  await seedNihfwOnce();
  const all = await listRecords<GovtJob>(KIND);
  // Notices waiting for review come first for the owner.
  return [...all.filter((j) => j.draft).sort((a, b) => b.createdAt.localeCompare(a.createdAt)), ...sortGovt(all.filter((j) => !j.draft))];
}

/** What everyone sees: checked notices that are open, upcoming, or closed in the last 30 days. */
export async function publicGovtJobs(): Promise<GovtJob[]> {
  return (await allGovtJobs()).filter((j) => !j.draft && daysLeft(j.lastDate) >= -KEEP_CLOSED_DAYS);
}

export async function govtJob(id: string): Promise<GovtJob | undefined> {
  return /^[a-z0-9]{6,16}$/.test(id) ? getRecord<GovtJob>(KIND, id) : undefined;
}

/** Add a new notice (no id) or change one. Saving a notice that was waiting for review publishes it. */
export async function saveGovtJob(raw: Partial<GovtJob>, id?: string): Promise<{ job: GovtJob } | { error: string }> {
  return withLock(async () => {
    const prev = id ? await govtJob(id) : undefined;
    if (id && !prev) return { error: "This notice was removed." };
    const r = cleanGovtJob(raw, prev);
    if ("error" in r) return r;
    const now = new Date().toISOString();
    const job: GovtJob = { ...r.job, id: prev?.id ?? newGovtId(), createdAt: prev?.createdAt ?? now, updatedAt: now, ...(prev?.sourceUrl ? { sourceUrl: prev.sourceUrl } : {}) };
    await setRecord(KIND, job.id, job);
    return { job };
  });
}

/** Store an auto-found notice as it is (a draft, or published when it already passed the checks). */
export async function putGovtJob(job: GovtJob) {
  await setRecord(KIND, job.id, job);
}

export async function removeGovtJob(id: string) {
  if (await govtJob(id)) await delRecord(KIND, id);
}
