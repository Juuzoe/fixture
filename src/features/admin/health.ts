import "server-only";
import type { SetupFacts } from "@/lib/setup-checks";
import { one } from "@/server/db/connection";
import { env, reviewsArePublic, searchIndexingOn } from "@/server/env";

/** What this server is set up with, for the checks on /admin/health. Says whether each setting is there, never its value. */
export function readSetupFacts(): SetupFacts {
  const key = env.STRIPE_SECRET_KEY ?? "";
  return {
    siteAddress: Boolean(env.NEXT_PUBLIC_APP_URL),
    supportEmail: Boolean(env.NEXT_PUBLIC_SUPPORT_EMAIL),
    payments: !key ? "stand-in" : key.includes("_live_") ? "stripe-live" : "stripe-test",
    webhookSecrets: env.STRIPE_WEBHOOK_SECRET.length,
    mailProvider: Boolean(env.RESEND_API_KEY),
    mailFromIsExample: env.MAIL_FROM.includes("@fixture.example"),
    google: Boolean(env.GOOGLE_CLIENT_ID),
    apple: Boolean(env.APPLE_CLIENT_ID),
    reviewsPublic: reviewsArePublic,
    searchIndexing: searchIndexingOn,
    seededAccounts: Number(one<{ n: number }>("SELECT COUNT(*) AS n FROM users WHERE email LIKE '%@fixture.local'")?.n ?? 0),
  };
}

/** Where an error was caught, in the admin's words. `route` is a page's pattern or a job's name, never an address someone asked for. */
export function whereLabel(source: string, route: string): string {
  if (source === "job") return `The ten-minute job: ${route}`;
  if (source === "action") return `A form or button on ${route}`;
  if (source === "render") return `The page ${route}`;
  if (source === "route") return `The endpoint ${route}`;
  return route || source;
}
