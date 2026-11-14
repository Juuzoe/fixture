import { expect, test } from "@playwright/test";
import Stripe from "stripe";
import { signIn } from "./support";
import { E2E_WEBHOOK_SECRET } from "./webhook-secret";

/**
 * Site health: what the server says about its own set-up, and the errors it has caught.
 * Needs the seed's admin. That a household gets none of this page is in security.spec.ts, with the other admin pages.
 */

// An address of its own, so these sign-ins count against nothing else in the run.
test.use({ extraHTTPHeaders: { "x-forwarded-for": `10.251.${Math.floor(Math.random() * 254)}.${1 + Math.floor(Math.random() * 254)}` } });

test("the admin sees what this server still needs, each with its command and never a secret's value", async ({ page }) => {
  await signIn(page, "admin@fixture.local", "fixture-admin-2026");
  await page.goto("/admin/health");
  await expect(page.getByRole("heading", { name: "Site health" })).toBeVisible();

  const setup = page.getByRole("table", { name: "Set-up checks for this server" });
  // The suite's server runs on the offline stand-in, with the seed's accounts in its database.
  const payments = setup.getByRole("row").filter({ hasText: "Payments" });
  await expect(payments).toContainText("Needs you");
  await expect(payments).toContainText("no money moves");
  await expect(payments).toContainText("ssh vps app-env fixture STRIPE_SECRET_KEY");
  await expect(setup.getByRole("row").filter({ hasText: "Seeded accounts" })).toContainText("Needs you");
  // Opening the site to search engines is a decision, not a fault.
  await expect(setup.getByRole("row").filter({ hasText: "Search engines" })).toContainText("Your choice");

  // The signing secret this server runs with is set, and the page says only that.
  await expect(page.getByRole("main")).not.toContainText(E2E_WEBHOOK_SECRET);
});

test("an error the server catches is listed on Site health, and the board points there", async ({ page, request }) => {
  // A correctly signed event that cannot be handled: Stripe is told to send it again, and the admin should hear of it.
  const payload = JSON.stringify({ id: `evt_e2e_health_${Date.now().toString(36)}`, object: "event", type: "payment_intent.succeeded", data: {} });
  const signature = Stripe.webhooks.generateTestHeaderString({ payload, secret: E2E_WEBHOOK_SECRET });
  const answer = await request.post("/api/stripe/webhook", { data: payload, headers: { "content-type": "application/json", "stripe-signature": signature } });
  expect(answer.status()).toBe(500);

  await signIn(page, "admin@fixture.local", "fixture-admin-2026");
  await page.goto("/admin/health");
  const errors = page.getByRole("table", { name: "Errors the server caught, latest first" });
  const caught = errors.getByRole("row").filter({ hasText: "/api/stripe/webhook: payment_intent.succeeded" });
  await expect(caught).toBeVisible();
  await expect(caught).toContainText("The endpoint");

  await page.goto("/admin/board");
  await expect(page.getByText(/^The server caught/)).toBeVisible();
  await expect(page.getByRole("main").getByRole("link", { name: "Site health" })).toBeVisible();
});
