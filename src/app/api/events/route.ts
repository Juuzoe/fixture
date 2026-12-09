import { z } from "zod";
import { consentedVisitor, recordPageView } from "@/features/analytics/record";
import { currentUser } from "@/server/auth/session";
import { readTextCapped } from "@/server/body";
import { isResettingDemo } from "@/server/env";
import { allow, clientKey } from "@/server/rate-limit";

const Body = z.object({
  path: z.string().max(300),
  query: z.string().max(1000).default(""),
  referrer: z.string().max(500).default(""),
  landing: z.boolean().default(false),
});

/** At most this many page views are kept a day, from everyone together: far above real traffic, far below a flood. */
const DAILY_CEILING = 50_000;
function underDailyCeiling(): boolean {
  return allow("events-day", "all", DAILY_CEILING, 24 * 60 * 60 * 1000);
}

/** Page views from the tracker (features/analytics/tracker.tsx). Answers 204 whatever happens: it is fire and forget. */
export async function POST(req: Request) {
  // The read-only demo records no page views.
  if (isResettingDemo) return new Response(null, { status: 204 });
  const visitor = await consentedVisitor();
  // Per address, and a ceiling for the whole site: anyone can send page views, and each is a row kept 13 months.
  if (!visitor || !allow("events", await clientKey(), 600, 60 * 60 * 1000) || !underDailyCeiling()) return new Response(null, { status: 204 });
  // Read with a ceiling: an oversized body is dropped as it streams in, never held whole.
  const text = await readTextCapped(req, 4000);
  if (text === null) return new Response(null, { status: 204 });
  let parsed;
  try {
    parsed = Body.safeParse(JSON.parse(text));
  } catch {
    return new Response(null, { status: 204 });
  }
  if (!parsed.success) return new Response(null, { status: 204 });
  const user = await currentUser();
  // The admin's own browsing, and the admin pages, are not the audience.
  if (user?.role === "admin" || parsed.data.path.startsWith("/admin")) return new Response(null, { status: 204 });
  await recordPageView(parsed.data, visitor, user?.id ?? null);
  return new Response(null, { status: 204 });
}
