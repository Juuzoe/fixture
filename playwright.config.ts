import { defineConfig, devices } from "@playwright/test";
import { ADMIN_ADDRESSES } from "./tests/e2e/admin-addresses";
import { E2E_WEBHOOK_SECRET } from "./tests/e2e/webhook-secret";
import { CONSENT_NO } from "./tests/e2e/consent";

const PORT = Number(process.env.E2E_PORT ?? 3210);
const octet = () => 1 + Math.floor(Math.random() * 254);

export default defineConfig({
  testDir: "tests/e2e",
  // The server compiles every route from the source on its first request (no dev cache, see next.config.ts), and the
  // primary task walks through a dozen of them in one test.
  timeout: 90_000,
  // `next dev` compiles each route and server action on its first request, two workers at once; from a cold .next
  // that alone can pass the default five seconds. Warm, every step answers in well under one.
  expect: { timeout: 15_000 },
  retries: 0,
  // The dev server renders on one thread. Left to itself Playwright takes a worker per two cores (eight on the machine
  // this was found on), every file's first test signs up or signs in in the same second, and each then waits behind
  // the others' page renders for longer than the 15 seconds above: with nine spec files the first wave failed every
  // time, and the same suite passed on four. E2E_WORKERS overrides it.
  workers: Number(process.env.E2E_WORKERS) || 4,
  use: {
    baseURL: process.env.E2E_BASE_URL ?? `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    // Sign-up and sign-in are limited per client address, and a dev server outlives a run. A made-up address per worker
    // keeps one run's sign-ups from counting against the next. Behind a real proxy, the proxy's own entry wins.
    extraHTTPHeaders: { "x-forwarded-for": `10.${octet()}.${octet()}.${octet()}` },
    ...devices["Desktop Chrome"],
    // Every browser has already answered the cookie question with "essential only": the banner never covers a button
    // and no visit is recorded. tests/e2e/audience.spec.ts starts without it to ask the question for real.
    storageState: { cookies: [CONSENT_NO], origins: [] },
  },
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: `npx next dev -p ${PORT}`,
        url: `http://localhost:${PORT}/api/health`,
        reuseExistingServer: true,
        timeout: 120_000,
        // Nothing reads ADMIN_EMAILS any more, but old servers still have it set. A server started here lists this run's
        // addresses in it, so tests/e2e/auth.spec.ts fails if a grant like the old one comes back.
        // Payments run on the offline test double, whatever keys .env.local holds: Next never overrides a variable
        // already set, empty means unset to env.ts, and without the secret key the publishable one is ignored. So the
        // suite needs no network and never reaches Stripe. Leave NEXT_PUBLIC_* alone: next dev 16.4 rebuilds and
        // reloads every page in a loop when one is set to "".
        env: {
          FIXTURE_E2E: "1",
          ADMIN_EMAILS: Object.values(ADMIN_ADDRESSES).join(","),
          STRIPE_SECRET_KEY: "",
          STRIPE_WEBHOOK_SECRET: E2E_WEBHOOK_SECRET,
          // Reviews are shown to the public only with this on (src/server/env.ts); tests/e2e/reviews.spec.ts checks
          // that they show. A warm server given with E2E_BASE_URL needs it in .env.local for the run.
          REVIEWS_PUBLIC: "1",
        },
      },
});
