import { randomBytes } from "node:crypto";
import { KEEP_CLOSED_DAYS, cleanGovtJob, daysLeft, sortGovt, type GovtJob } from "@/lib/govtJobs";
import { delRecord, getRecord, listRecords, setRecord, withLock } from "./storage";

const KIND = "govtjob";

export async function allGovtJobs(): Promise<GovtJob[]> {
  return sortGovt(await listRecords<GovtJob>(KIND));
}

/** What everyone sees: open and upcoming notices, plus ones that closed in the last 30 days. */
export async function publicGovtJobs(): Promise<GovtJob[]> {
  return (await allGovtJobs()).filter((j) => daysLeft(j.lastDate) >= -KEEP_CLOSED_DAYS);
}

export async function govtJob(id: string): Promise<GovtJob | undefined> {
  return /^[a-z0-9]{6,16}$/.test(id) ? getRecord<GovtJob>(KIND, id) : undefined;
}

/** Add a new notice (no id) or change one. */
export async function saveGovtJob(raw: Partial<GovtJob>, id?: string): Promise<{ job: GovtJob } | { error: string }> {
  return withLock(async () => {
    const prev = id ? await govtJob(id) : undefined;
    if (id && !prev) return { error: "This notice was removed." };
    const r = cleanGovtJob(raw, prev);
    if ("error" in r) return r;
    const now = new Date().toISOString();
    const job: GovtJob = { ...r.job, id: prev?.id ?? randomBytes(6).toString("hex").slice(0, 8), createdAt: prev?.createdAt ?? now, updatedAt: now };
    await setRecord(KIND, job.id, job);
    return { job };
  });
}

export async function removeGovtJob(id: string) {
  if (await govtJob(id)) await delRecord(KIND, id);
}
