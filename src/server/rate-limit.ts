import "server-only";
import { headers } from "next/headers";
import { isResettingDemo } from "./env";
import { hit, pickClientIp } from "./rate-limit-core";

/**
 * How many proxies of ours sit between the visitor and the app, set with TRUSTED_PROXY_HOPS (default 1: one reverse
 * proxy such as Caddy). Behind a CDN plus a proxy it is 2. Too low and every visitor shares the CDN's address; too
 * high and a visitor can pick their own key by forging the header.
 */
function trustedProxyHops(): number {
  const raw = process.env.TRUSTED_PROXY_HOPS?.trim();
  return raw ? Number(raw) : 1;
}

/**
 * The visitor's address: the X-Forwarded-For entry our trusted proxies appended (see `pickClientIp`), or, with no
 * usable header, the address the connection came from as the proxy reports it in X-Real-IP.
 */
export async function clientKey(): Promise<string> {
  const h = await headers();
  return pickClientIp(h.get("x-forwarded-for"), trustedProxyHops(), h.get("x-real-ip")?.trim() || "unknown");
}

/** True when the caller may proceed. Counts are kept in SQLite (rate-limit-core.ts), so they survive a restart. */
export function allow(bucket: string, key: string, max: number, windowMs: number): boolean {
  // The read-only demo keeps no counts: its database refuses writes.
  if (isResettingDemo) return true;
  return hit(`${bucket}:${key}`, max, windowMs);
}
