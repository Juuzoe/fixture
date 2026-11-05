import "server-only";
import { cookies, headers } from "next/headers";
import { all, one, run } from "@/server/db/connection";
import { nowIso } from "@/lib/ids";
import { districtOf, isDistrict } from "@/lib/postcode";
import { isServiceId } from "@/lib/services";
import { deviceOf, isBot, sourceOf, type PageView } from "./classify.ts";
import { CONSENT_COOKIE, VISITOR_COOKIE, VISITOR_ID } from "./consent";

export type { PageView };

/** The consented browser's id, or null: without a yes there is nothing to record and nothing is. */
export async function consentedVisitor(): Promise<string | null> {
  const jar = await cookies();
  if (jar.get(CONSENT_COOKIE)?.value !== "yes") return null;
  const id = jar.get(VISITOR_COOKIE)?.value;
  return id && VISITOR_ID.test(id) ? id : null;
}

export async function recordPageView(view: PageView, visitorId: string, userId: string | null): Promise<void> {
  const h = await headers();
  const ua = h.get("user-agent") ?? "";
  if (isBot(ua)) return;
  const host = (h.get("x-forwarded-host") ?? h.get("host") ?? "").split(":")[0] ?? "";
  const path = view.path.startsWith("/") ? view.path.slice(0, 200) : "/";
  const q = new URLSearchParams(view.query);
  // A search keeps its district and service; the full postcode never leaves the request.
  const postcode = q.get("postcode");
  const district = postcode ? (districtOf(postcode) ?? "") : isDistrict(q.get("district") ?? "") ? (q.get("district") ?? "").toUpperCase() : "";
  const service = isServiceId(q.get("service")) ? (q.get("service") as string) : "";
  const { source, medium, campaign } = sourceOf(view, host);
  run(
    `INSERT INTO events (at, name, visitor_id, user_id, path, source, medium, campaign, device, district, service) VALUES (?, 'page_view', ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    nowIso(),
    visitorId,
    userId,
    path,
    source,
    medium,
    campaign,
    deviceOf(ua),
    district,
    service,
  );
}

/**
 * A new account from a browser that said yes: its earlier visits become the account's, and the account keeps where the
 * first one came from. Called by sign-up. A browser that said no leaves the account with only what the form asked.
 */
export async function attributeNewAccount(userId: string): Promise<void> {
  const visitor = await consentedVisitor();
  if (!visitor) return;
  run(`UPDATE events SET user_id = ? WHERE visitor_id = ? AND user_id IS NULL`, userId, visitor);
  const first = one<{ source: string; medium: string; campaign: string }>(
    `SELECT source, medium, campaign FROM events WHERE visitor_id = ? AND source != '' ORDER BY id LIMIT 1`,
    visitor,
  );
  if (first) run(`UPDATE users SET first_source = ? WHERE id = ?`, [first.source, first.medium, first.campaign].filter(Boolean).join(" / "), userId);
}

/** Anything older than 13 months goes: long enough to compare a season with last year's. Run with the payment round. */
export function pruneEvents(now: Date): number {
  const cutoff = new Date(now.getTime() - 396 * 24 * 60 * 60 * 1000).toISOString();
  const before = all<{ n: number }>(`SELECT COUNT(*) AS n FROM events WHERE at < ?`, cutoff)[0]?.n ?? 0;
  if (before) run(`DELETE FROM events WHERE at < ?`, cutoff);
  return before;
}
