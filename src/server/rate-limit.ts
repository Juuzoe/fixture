import "server-only";
import { headers } from "next/headers";
import { hit } from "./rate-limit-core";

/**
 * The address the reverse proxy saw. The last X-Forwarded-For entry is the one our own proxy appended;
 * earlier entries are client-supplied and can be forged to dodge the limit.
 */
export async function clientKey(): Promise<string> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for")?.split(",").at(-1)?.trim();
  return forwarded || h.get("x-real-ip") || "unknown";
}

/** True when the caller may proceed. State is per process, which matches the single-process deploy. */
export function allow(bucket: string, key: string, max: number, windowMs: number): boolean {
  return hit(`${bucket}:${key}`, max, windowMs);
}
