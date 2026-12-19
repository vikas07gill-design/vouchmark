import { ALL_INDIA, cleanGovtJob, type GovtJob } from "@/lib/govtJobs";
import { extractGovt, type GovtDraft } from "@/lib/govtExtract";
import { DEFAULT_GOVT_FEEDS, parseFeed, wanted, type GovtFeedCache, type GovtFeedSetting } from "@/lib/govtFeeds";
import { getRecord, setRecord } from "./storage";
import { allGovtJobs, newGovtId, putGovtJob } from "./govtJobs";
import { docText, safeFetch } from "./safeFetch";

const FRESH_MS = 6 * 3600 * 1000; // check feeds again after 6 hours
const MAX_NEW = 15; // new notices per check (each one's page is read)

export async function govtFeedSetting(): Promise<GovtFeedSetting> {
  return { ...DEFAULT_GOVT_FEEDS, ...((await getRecord<Partial<GovtFeedSetting>>("setting", "govt_feeds")) ?? {}) };
}
export async function govtFeedCache(): Promise<GovtFeedCache> {
  return (await getRecord<GovtFeedCache>("cache", "govt_feeds")) ?? { fetchedAt: "", errors: [], added: 0, seen: [] };
}

/** Read one official link (page or PDF) and fill what we can. */
export async function readNotice(url: string, timeoutMs = 15000): Promise<{ draft: GovtDraft; pdf: boolean } | { error: string }> {
  const f = await safeFetch(url, { timeoutMs });
  if ("error" in f) return f;
  const { text, title, pdf } = await docText(f);
  if (text.replace(/\s/g, "").length < 40) return { error: pdf ? "This PDF has no readable text (it looks like a scanned copy). Fill the form by hand." : "We couldn't read any text on this page." };
  const draft = extractGovt(text, title || undefined);
  if (pdf) draft.notificationUrl = f.url;
  return { draft, pdf };
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

let running: Promise<void> | undefined;

/** Check the feeds (owner's button, or when the last check is older than 6 hours) and add new notices. */
export async function refreshGovtFeeds(force = false): Promise<void> {
  const s = await govtFeedSetting();
  if (!s.on || !s.feeds.length) return;
  const cache = await govtFeedCache();
  if (!force && cache.fetchedAt && Date.now() - Date.parse(cache.fetchedAt) < FRESH_MS) return;
  running ??= (async () => {
    try {
      // Mark the check as started so visitors arriving meanwhile don't start another one.
      await setRecord("cache", "govt_feeds", { ...cache, fetchedAt: new Date().toISOString() });
      const errors: string[] = [];
      const seen = new Set(cache.seen);
      const existing = await allGovtJobs();
      const known = new Set(existing.flatMap((j) => [j.sourceUrl ?? "", j.applyUrl, norm(j.title)]).filter(Boolean));
      let added = 0;
      for (const feed of s.feeds.slice(0, 10)) {
        const f = await safeFetch(feed, { maxBytes: 3 * 1024 * 1024, accept: "application/rss+xml, application/atom+xml, application/xml, text/xml" });
        if ("error" in f) { errors.push(`${feed}: ${f.error}`); continue; }
        const items = parseFeed(new TextDecoder().decode(f.bytes));
        if (!items.length) { errors.push(`${feed}: no items found (is this an RSS or Atom feed link?)`); continue; }
        for (const it of items) {
          if (added >= MAX_NEW) break;
          if (seen.has(it.link)) continue;
          seen.add(it.link);
          if (!wanted(it.title, s.words) || known.has(it.link) || known.has(norm(it.title))) continue;
          const read = await readNotice(it.link, 10000);
          const d: GovtDraft = "error" in read ? extractGovt(it.summary, it.title) : read.draft;
          const now = new Date().toISOString();
          const base: GovtJob = {
            id: newGovtId(), title: it.title.slice(0, 140), org: d.org ?? hostOf(it.link), category: d.category ?? "Other", state: d.state ?? ALL_INDIA,
            posts: d.posts ?? 0, qualification: d.qualification ?? "", ageLimit: d.ageLimit ?? "", fee: d.fee ?? "", salary: d.salary ?? "",
            startDate: d.startDate ?? "", lastDate: d.lastDate ?? "", examDate: d.examDate ?? "", selection: d.selection ?? "", details: "",
            applyUrl: it.link, notificationUrl: d.notificationUrl ?? "", featured: false, sourceUrl: it.link, createdAt: now, updatedAt: now,
          };
          // Publish straight away only when the owner allows it and the notice passes the same checks as a typed one.
          const ok = s.autoPublish && base.lastDate >= new Date().toISOString().slice(0, 10) && !("error" in cleanGovtJob(base));
          await putGovtJob(ok ? base : { ...base, draft: true });
          known.add(it.link); known.add(norm(it.title));
          added++;
        }
      }
      await setRecord("cache", "govt_feeds", { fetchedAt: new Date().toISOString(), errors, added, seen: [...seen].slice(-3000) } satisfies GovtFeedCache);
    } catch (e) {
      console.error("govt feeds check failed", e);
    } finally {
      running = undefined;
    }
  })();
  return running;
}

function hostOf(link: string) {
  try { return new URL(link).hostname.replace(/^www\./, ""); } catch { return "Government notice"; }
}
