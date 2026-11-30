import { expect, test, type Page } from "@playwright/test";
import { row } from "./support";

/**
 * The account emails, followed the way a person would: the link is read from the outbox, where every email is kept
 * whether or not a provider is set, and opened. Needs no email provider.
 */

// An address of its own, so these sign-ups count against nothing else in the run.
test.use({ extraHTTPHeaders: { "x-forwarded-for": `10.251.${Math.floor(Math.random() * 254)}.${1 + Math.floor(Math.random() * 254)}` } });

/** The path and query of the link in the newest email of this kind to this address. */
function linkIn(to: string, kind: string, path: string): string {
  const { body } = row<{ body: string }>("SELECT body FROM email_outbox WHERE to_email = ? AND kind = ? ORDER BY created_at DESC LIMIT 1", to, kind);
  const m = body.match(new RegExp(`https?://\\S+?(${path.replace("/", "\\/")}\\?token=\\S+)`));
  if (!m?.[1]) throw new Error(`No ${path} link in the ${kind} email to ${to}`);
  return m[1];
}

async function signUp(page: Page, email: string) {
  await page.goto("/sign-up?role=household");
  await page.getByLabel("Your name").fill("Mae Testwood");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mobile number").fill("07700 900321");
  await page.getByLabel("Postcode").fill("B15 2TT");
  await page.getByLabel("Password").fill("fixture-e2e-2026");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/find\?welcome=1/);
}

test("a new account confirms its email from the link it was sent", async ({ page }) => {
  const email = `e2e.confirm.${Date.now()}@fixture.local`;
  await signUp(page, email);
  await page.goto("/home");
  await expect(page.getByText("Confirm your email address.")).toBeVisible();

  await page.goto(linkIn(email, "email-verify", "/verify-email"));
  await page.getByRole("button", { name: "Confirm my email" }).click();
  await expect(page).toHaveURL(/\/verify-email\?done=1/);
  await expect(page.getByText("Email confirmed.")).toBeVisible();

  await page.goto("/home");
  await expect(page.getByRole("heading", { name: "Mae’s home" })).toBeVisible();
  await expect(page.getByText("Confirm your email address.")).toHaveCount(0);
});

test("a forgotten password is reset from the emailed link, which also confirms the address", async ({ page, context }) => {
  const email = `e2e.reset.${Date.now()}@fixture.local`;
  await signUp(page, email);
  await context.clearCookies();

  await page.goto("/forgot-password");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send the link" }).click();
  await expect(page.getByText("Check your email.")).toBeVisible();

  // The email is written once the page has been answered, so it may be a moment behind it.
  await expect(() => linkIn(email, "password-reset", "/reset-password")).toPass();
  await page.goto(linkIn(email, "password-reset", "/reset-password"));
  await page.getByLabel("New password").fill("fixture-e2e-2026-new");
  await page.getByRole("button", { name: "Set the new password" }).click();
  await expect(page).toHaveURL(/\/sign-in\?reset=1/);

  // Exact labels: the reset page stays mounted, hidden, with its "New password" field.
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill("fixture-e2e-2026-new");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/home/);
  await expect(page.getByRole("heading", { name: "Mae’s home" })).toBeVisible();
  await expect(page.getByText("Confirm your email address.")).toHaveCount(0);
});
