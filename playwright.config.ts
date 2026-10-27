import { defineConfig, devices } from "@playwright/test";
import { ADMIN_ADDRESSES } from "./tests/e2e/admin-addresses";

const PORT = Number(process.env.E2E_PORT ?? 3210);
const octet = () => 1 + Math.floor(Math.random() * 254);

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  retries: 0,
  use: {
    baseURL: process.env.E2E_BASE_URL ?? `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    // Sign-up and sign-in are limited per client address, and a dev server outlives a run. A made-up address per worker
    // keeps one run's sign-ups from counting against the next. Behind a real proxy, the proxy's own entry wins.
    extraHTTPHeaders: { "x-forwarded-for": `10.${octet()}.${octet()}.${octet()}` },
    ...devices["Desktop Chrome"],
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
        env: { ADMIN_EMAILS: Object.values(ADMIN_ADDRESSES).join(",") },
      },
});
