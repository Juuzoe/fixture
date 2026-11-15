import "server-only";
import { all, one } from "@/server/db/connection";
import { heardFromLabel } from "@/lib/heard-from";
import { pageGroup } from "./classify.ts";
import { parseOffersJson, SERVICES, type ServiceId } from "@/lib/services";
import { parseSlotsJson, WINDOWS } from "@/lib/slots";

// Who Fixture is for, from two sources: what accounts told us (districts, services, windows, how they heard), which
// covers everyone, and the visits of browsers that allowed analytics (features/analytics/record.ts), which covers
// only them. The admin's Audience view (src/cms/views/audience.tsx) shows both, and says which is which.

export type Row = { key: string; n: number };

const since = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();
const count = (sql: string, ...p: (string | number)[]) => one<{ n: number }>(sql, ...p)?.n ?? 0;

function tally(values: string[]): Row[] {
  const m = new Map<string, number>();
  for (const v of values) m.set(v, (m.get(v) ?? 0) + 1);
  return [...m.entries()].map(([key, n]) => ({ key, n })).sort((a, b) => b.n - a.n || a.key.localeCompare(b.key));
}

function median(xs: number[]): number | null {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid]! : Math.round((s[mid - 1]! + s[mid]!) / 2);
}

// ── Visits (analytics allowed only) ──────────────────────────────────────────

export type Visits = {
  visitors: number;
  pageViews: number;
  searchers: number;
  /** Visitors who went on to make an account, either side. */
  converted: number;
  byDay: Array<{ day: string; visitors: number }>;
  devices: Row[];
  pages: Array<{ path: string; views: number; visitors: number }>;
};

/**
 * pageGroup (classify.ts) as SQL, so the database adds up the pages and only the top twelve come back. Reading every
 * row of the window into JavaScript held the one process that serves everyone, and anyone can send page views.
 */
const PAGE_GROUP = `CASE
  WHEN path LIKE '/pros/%' THEN '${pageGroup("/pros/x")}'
  WHEN path LIKE '/introductions/%' THEN '${pageGroup("/introductions/x")}'
  WHEN path LIKE '/blog/%' THEN '${pageGroup("/blog/x")}'
  ELSE path END`;

export function visits(days = 30): Visits {
  const from = since(days);
  const pages = all<{ path: string; views: number; visitors: number }>(
    `SELECT ${PAGE_GROUP} AS path, COUNT(*) AS views, COUNT(DISTINCT visitor_id) AS visitors
       FROM events WHERE at >= ? GROUP BY 1 ORDER BY views DESC, path LIMIT 12`,
    from,
  ).map((r) => ({ ...r }));
  // One pass over the window, on events_by_at. As four queries, SQLite with no statistics read three of them through
  // events_by_visitor, which is the whole thirteen months.
  const totals = one<{ visitors: number; pageViews: number; searchers: number; converted: number }>(
    `SELECT COUNT(DISTINCT visitor_id) AS visitors, COUNT(*) AS pageViews,
            COUNT(DISTINCT CASE WHEN path = '/find' AND district != '' THEN visitor_id END) AS searchers,
            COUNT(DISTINCT CASE WHEN user_id IS NOT NULL THEN visitor_id END) AS converted
       FROM events WHERE at >= ?`,
    from,
  );
  return {
    visitors: totals?.visitors ?? 0,
    pageViews: totals?.pageViews ?? 0,
    searchers: totals?.searchers ?? 0,
    converted: totals?.converted ?? 0,
    byDay: all<{ day: string; visitors: number }>(
      `SELECT substr(at, 1, 10) AS day, COUNT(DISTINCT visitor_id) AS visitors FROM events WHERE at >= ? GROUP BY day ORDER BY day`,
      from,
    ).map((r) => ({ ...r })),
    devices: all<{ key: string; n: number }>(
      `SELECT device AS key, COUNT(DISTINCT visitor_id) AS n FROM events WHERE at >= ? GROUP BY device ORDER BY n DESC`,
      from,
    ).map((r) => ({ ...r })),
    pages,
  };
}

export type SourceRow = { source: string; medium: string; visitors: number; households: number; pros: number };

/** Where visits start, by each visitor's first page, and how many of them became a household or a pro. */
export function sources(days = 30): SourceRow[] {
  return all<SourceRow>(
    `WITH firsts AS (
       SELECT visitor_id, source, medium FROM events
        WHERE id IN (SELECT MIN(id) FROM events WHERE at >= ? AND source != '' GROUP BY visitor_id)
     ),
     accounts AS (
       SELECT DISTINCT e.visitor_id, u.role FROM events e JOIN users u ON u.id = e.user_id
     )
     SELECT f.source, f.medium, COUNT(*) AS visitors,
            SUM(CASE WHEN a.role = 'household' THEN 1 ELSE 0 END) AS households,
            SUM(CASE WHEN a.role = 'cleaner' THEN 1 ELSE 0 END) AS pros
       FROM firsts f LEFT JOIN accounts a ON a.visitor_id = f.visitor_id
      GROUP BY f.source, f.medium ORDER BY visitors DESC LIMIT 15`,
    since(days),
  ).map((r) => ({ ...r }));
}

export type SearchRow = { district: string; searches: number; visitors: number };

export function searches(days = 30): { districts: SearchRow[]; services: Row[] } {
  const from = since(days);
  return {
    districts: all<SearchRow>(
      `SELECT district, COUNT(*) AS searches, COUNT(DISTINCT visitor_id) AS visitors FROM events
        WHERE at >= ? AND path = '/find' AND district != '' GROUP BY district ORDER BY visitors DESC LIMIT 20`,
      from,
    ).map((r) => ({ ...r })),
    services: all<Row>(
      `SELECT service AS key, COUNT(DISTINCT visitor_id) AS n FROM events WHERE at >= ? AND path = '/find' AND service != '' GROUP BY service ORDER BY n DESC`,
      from,
    ).map((r) => ({ key: SERVICES.find((s) => s.id === r.key)?.name ?? r.key, n: r.n })),
  };
}

// ── Accounts (everyone) ──────────────────────────────────────────────────────

export type SideCommon = {
  total: number;
  new30: number;
  heardFrom: Row[];
  firstSource: Row[];
  byWeek: Array<{ week: string; n: number }>;
};

function common(role: "household" | "cleaner"): SideCommon {
  const users = all<{ heard_from: string; first_source: string; created_at: string }>(`SELECT heard_from, first_source, created_at FROM users WHERE role = ?`, role);
  const weekStart = (iso: string) => {
    const d = new Date(iso.slice(0, 10) + "T00:00:00Z");
    d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
    return d.toISOString().slice(0, 10);
  };
  const cutoff = since(12 * 7);
  return {
    total: users.length,
    new30: users.filter((u) => u.created_at >= since(30)).length,
    heardFrom: tally(users.map((u) => heardFromLabel(u.heard_from))),
    firstSource: tally(users.filter((u) => u.first_source).map((u) => u.first_source)),
    byWeek: tally(users.filter((u) => u.created_at >= cutoff).map((u) => weekStart(u.created_at)))
      .map((r) => ({ week: r.key, n: r.n }))
      .sort((a, b) => a.week.localeCompare(b.week)),
  };
}

export type Households = SideCommon & {
  districts: Row[];
  frequency: Row[];
  hours: Row[];
  /** Households with each window ticked: [day 1..7][am, pm, eve]. */
  windows: number[][];
  services: Row[];
  withCard: number;
  asked: number;
};

export function households(): Households {
  const profiles = all<{ district: string; frequency: string; hours: number; slots: string; card_last4: string | null }>(
    `SELECT h.district, h.frequency, h.hours, h.slots, h.card_last4 FROM household_profiles h JOIN users u ON u.id = h.user_id WHERE u.role = 'household'`,
  );
  const windows = Array.from({ length: 7 }, () => WINDOWS.map(() => 0));
  for (const p of profiles) {
    for (const s of parseSlotsJson(p.slots)) {
      const w = WINDOWS.findIndex((x) => x.id === s.window);
      if (w >= 0) windows[s.day - 1]![w]!++;
    }
  }
  return {
    ...common("household"),
    districts: tally(profiles.filter((p) => p.district).map((p) => p.district)),
    frequency: tally(profiles.map((p) => (p.frequency === "fortnightly" ? "Every two weeks" : "Every week"))),
    hours: tally(profiles.map((p) => `${p.hours} hours`)),
    windows,
    services: all<{ key: string; n: number }>(`SELECT service AS key, COUNT(DISTINCT household_id) AS n FROM introductions GROUP BY service ORDER BY n DESC`).map((r) => ({
      key: SERVICES.find((s) => s.id === r.key)?.name ?? r.key,
      n: r.n,
    })),
    withCard: profiles.filter((p) => p.card_last4).length,
    asked: count(`SELECT COUNT(DISTINCT household_id) AS n FROM introductions`),
  };
}

export type Pros = SideCommon & {
  status: Row[];
  homeDistricts: Row[];
  services: Array<{ id: ServiceId; name: string; pros: number; medianRate: number | null }>;
  experience: Row[];
  documentsReady: number;
  withPhoto: number;
};

export function pros(): Pros {
  const rows = all<{ status: string; home_district: string; services: string; years_experience: number; dbs_status: string; insurance_status: string; photo_version: number | null }>(
    `SELECT c.status, c.home_district, c.services, c.years_experience, c.dbs_status, c.insurance_status, c.photo_version FROM cleaner_profiles c`,
  );
  const offers = rows.map((r) => parseOffersJson(r.services));
  const band = (y: number) => (y < 2 ? "Under 2 years" : y < 5 ? "2 to 4 years" : y < 10 ? "5 to 9 years" : "10 years or more");
  const statusLabel: Record<string, string> = { pending: "Being vetted", approved: "Approved", paused: "Paused", rejected: "Not approved" };
  return {
    ...common("cleaner"),
    status: tally(rows.map((r) => statusLabel[r.status] ?? r.status)),
    homeDistricts: tally(rows.filter((r) => r.home_district).map((r) => r.home_district)),
    services: SERVICES.map((s) => {
      const rates = offers.flatMap((o) => o.filter((x) => x.id === s.id).map((x) => x.rate_pence));
      return { id: s.id, name: s.name, pros: rates.length, medianRate: median(rates) };
    }).sort((a, b) => b.pros - a.pros),
    experience: tally(rows.map((r) => band(r.years_experience))),
    documentsReady: rows.filter((r) => r.dbs_status === "held" && r.insurance_status === "held").length,
    withPhoto: rows.filter((r) => r.photo_version).length,
  };
}

export type DistrictBalance = { district: string; households: number; searchers30: number; waitlist: number; pros: number };

/** Demand against supply, district by district: where to recruit pros next, and where households are waiting. */
export function balance(): DistrictBalance[] {
  const m = new Map<string, DistrictBalance>();
  const get = (d: string) => m.get(d) ?? (m.set(d, { district: d, households: 0, searchers30: 0, waitlist: 0, pros: 0 }), m.get(d)!);
  for (const r of all<{ district: string; n: number }>(`SELECT district, COUNT(*) AS n FROM household_profiles WHERE district != '' GROUP BY district`)) get(r.district).households = r.n;
  for (const r of all<{ district: string; n: number }>(
    `SELECT district, COUNT(DISTINCT visitor_id) AS n FROM events WHERE at >= ? AND path = '/find' AND district != '' GROUP BY district`,
    since(30),
  ))
    get(r.district).searchers30 = r.n;
  for (const r of all<{ district: string; n: number }>(`SELECT district, COUNT(*) AS n FROM waitlist GROUP BY district`)) get(r.district).waitlist = r.n;
  for (const r of all<{ districts: string; home_district: string }>(`SELECT districts, home_district FROM cleaner_profiles WHERE status = 'approved'`)) {
    let ds: string[] = [];
    try {
      ds = JSON.parse(r.districts);
    } catch {
      ds = [];
    }
    for (const d of new Set([...ds, r.home_district].filter(Boolean))) get(d).pros++;
  }
  return [...m.values()].sort((a, b) => b.households + b.searchers30 + b.waitlist - (a.households + a.searchers30 + a.waitlist) || a.district.localeCompare(b.district));
}
