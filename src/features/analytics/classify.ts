// What a page view is, from what the browser sends: pure, so the tests can stand on any input (classify.test.ts).

export type PageView = { path: string; query: string; referrer: string; landing: boolean };

/** Whole site names, so "interest-rates.com" is not taken for t.co, nor "googleish.org" for Google. */
const SEARCH = /(^|\.)(google\.[a-z.]+|bing\.com|duckduckgo\.com|search\.yahoo\.com|ecosia\.org|search\.brave\.com)$/;
const SOCIAL = ["facebook.com", "fb.com", "instagram.com", "tiktok.com", "twitter.com", "x.com", "t.co", "linkedin.com", "lnkd.in", "nextdoor.co.uk", "nextdoor.com", "reddit.com", "pinterest.com", "pinterest.co.uk", "threads.net", "youtube.com", "whatsapp.com"];

/** Phone, tablet or computer, from the user-agent string, which is read and thrown away. */
export function deviceOf(ua: string): "mobile" | "tablet" | "desktop" {
  if (/iPad|Tablet|PlayBook|Silk|Android(?!.*Mobile)/i.test(ua)) return "tablet";
  if (/Mobi|iPhone|Android/i.test(ua)) return "mobile";
  return "desktop";
}

/**
 * Where a visit came from, from its first page: utm_ parameters when a link carried them, a pro's invite link (?ref=),
 * otherwise the referring site's name, otherwise "direct". Later pages carry none: the first one is the visit's source.
 */
export function sourceOf(view: PageView, ownHost: string): { source: string; medium: string; campaign: string } {
  if (!view.landing) return { source: "", medium: "", campaign: "" };
  const q = new URLSearchParams(view.query);
  const clip = (s: string | null) => (s ?? "").trim().toLowerCase().slice(0, 60);
  if (q.get("utm_source")) return { source: clip(q.get("utm_source")), medium: clip(q.get("utm_medium")), campaign: clip(q.get("utm_campaign")) };
  if (q.get("ref")) return { source: "pro-invite", medium: "referral", campaign: "" };
  try {
    const host = new URL(view.referrer).hostname.replace(/^www\./, "");
    if (host && host !== ownHost.replace(/^www\./, "")) {
      const medium = SEARCH.test(host) ? "search" : SOCIAL.some((d) => host === d || host.endsWith(`.${d}`)) ? "social" : "referral";
      return { source: host.slice(0, 60), medium, campaign: "" };
    }
  } catch {
    // No referrer, or not a URL: typed in, a bookmark, or an app that sends none.
  }
  return { source: "direct", medium: "", campaign: "" };
}

const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|monitor/i;

/** Crawlers and uptime checks, which are not visitors. */
export function isBot(ua: string): boolean {
  return BOT.test(ua);
}

/** /pros/abc123 and /introductions/xyz are one page each, whoever they are about. */
export function pageGroup(path: string): string {
  return path.replace(/^\/(pros|introductions|admin\/pros|admin\/clients)\/[^/]+/, "/$1/…").replace(/^\/blog\/[^/]+/, "/blog/…");
}
