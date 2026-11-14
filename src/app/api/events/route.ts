import { z } from "zod";
import { consentedVisitor, recordPageView } from "@/features/analytics/record";
import { currentUser } from "@/server/auth/session";
import { allow, clientKey } from "@/server/rate-limit";

const Body = z.object({
  path: z.string().max(300),
  query: z.string().max(1000).default(""),
  referrer: z.string().max(500).default(""),
  landing: z.boolean().default(false),
});

/** Page views from the tracker (features/analytics/tracker.tsx). Answers 204 whatever happens: it is fire and forget. */
export async function POST(req: Request) {
  const visitor = await consentedVisitor();
  if (!visitor || !allow("events", await clientKey(), 600, 60 * 60 * 1000)) return new Response(null, { status: 204 });
  const text = await req.text();
  if (text.length > 4000) return new Response(null, { status: 204 });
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
