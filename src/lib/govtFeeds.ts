// Feeds the site checks for new government job notices (RSS or Atom), e.g. a Google Alert
// set to "Deliver to: RSS feed", or a department's own "What's new" feed.

export type GovtFeedSetting = {
  on: boolean;
  /** Feed links, up to 10. */
  feeds: string[];
  /** Only take items whose title has one of these words (empty = take every item). */
  words: string[];
  /** Publish straight away when the notice's last date and apply link were found; otherwise it waits for review. */
  autoPublish: boolean;
};
export const DEFAULT_GOVT_FEEDS: GovtFeedSetting = { on: false, feeds: [], words: ["recruitment", "vacancy", "vacancies", "notification", "bharti", "posts"], autoPublish: false };

export type GovtFeedCache = { fetchedAt: string; errors: string[]; added: number; seen: string[] };

export type FeedItem = { title: string; link: string; date: string; summary: string };

// Entities first (feeds often escape their HTML), then tags.
const decode = (s: string) => s
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
  .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"')
  .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n))).replace(/&amp;/g, "&")
  .replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const tag = (xml: string, name: string) => new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, "i").exec(xml)?.[1] ?? "";

/** Google Alerts (and some others) wrap the real link: https://www.google.com/url?...&url=<real>. */
export function unwrapLink(link: string) {
  try {
    const u = new URL(link);
    if (/(^|\.)google\.[a-z.]+$/.test(u.hostname) && u.pathname === "/url") return u.searchParams.get("url") || u.searchParams.get("q") || link;
  } catch { /* keep as is */ }
  return link;
}

/** Items of an RSS or Atom feed. */
export function parseFeed(xml: string): FeedItem[] {
  const blocks = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) ?? xml.match(/<entry[\s>][\s\S]*?<\/entry>/gi) ?? [];
  return blocks.slice(0, 100).flatMap((b) => {
    const href = /<link[^>]*href=["']([^"']+)["']/i.exec(b)?.[1] ?? decode(tag(b, "link"));
    const link = unwrapLink(href.replace(/&amp;/g, "&").trim());
    const title = decode(tag(b, "title"));
    if (!title || !/^https?:\/\//i.test(link)) return [];
    const d = Date.parse(decode(tag(b, "pubDate") || tag(b, "updated") || tag(b, "published") || tag(b, "dc:date")));
    return [{ title: title.slice(0, 200), link, date: Number.isNaN(d) ? "" : new Date(d).toISOString(), summary: decode(tag(b, "description") || tag(b, "content") || tag(b, "summary")).slice(0, 2000) }];
  });
}

/** Does the title look like a job notice (one of the owner's words)? */
export const wanted = (title: string, words: string[]) => !words.length || words.some((w) => w && title.toLowerCase().includes(w.toLowerCase()));
