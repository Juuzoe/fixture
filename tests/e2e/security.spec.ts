import { expect, test } from "@playwright/test";
import { signIn } from "./support";

/**
 * The holes the November 2026 security review found, each kept shut by a test that fails if it reopens.
 * Needs the seed: the household priya@fixture.local, the pro agnieszka@fixture.local and the admin.
 */

// An address of its own, so these sign-ins count against nothing else in the run.
test.use({ extraHTTPHeaders: { "x-forwarded-for": `10.252.${Math.floor(Math.random() * 254)}.${1 + Math.floor(Math.random() * 254)}` } });

const ADMIN_PAGES = ["/admin/clients", "/admin/pros", "/admin/emails", "/admin/introductions", "/admin/board", "/admin/dashboard", "/admin/health"];

test("a household asking for an admin page gets none of its data, in the page or in the data behind it", async ({ page }) => {
  await signIn(page, "priya@fixture.local", "fixture-household-2026");
  for (const path of ADMIN_PAGES) {
    // Once as a page, once as the data a client navigation asks for.
    const asked: Array<Record<string, string>> = [{}, { rsc: "1" }];
    for (const headers of asked) {
      const body = await (await page.request.get(path, { headers })).text();
      const others = (body.match(/[a-z0-9.]+@fixture\.local/g) ?? []).filter((email) => email !== "priya@fixture.local");
      expect(others, `${path} ${JSON.stringify(headers)}`).toEqual([]);
    }
  }
  await page.goto("/admin/clients");
  await expect(page.getByRole("heading", { name: "This page is for the Fixture admin." })).toBeVisible();
});

test("the admin still sees the admin pages", async ({ page }) => {
  await signIn(page, "admin@fixture.local", "fixture-admin-2026");
  await page.goto("/admin/clients");
  await expect(page.getByRole("heading", { name: "Households" })).toBeVisible();
  // The list is paged, so any household's address will do: the point is that the admin gets the data.
  await expect(page.getByRole("main").getByText(/@fixture\.local/).filter({ visible: true }).first()).toBeVisible();
});

test("a next address that would leave the site is ignored at sign-in", async ({ page }) => {
  // A tab in the path is dropped by the browser, which turns the rest into another site's address.
  await page.goto(`/sign-in?next=${encodeURIComponent("/\t/evil.example")}`);
  await page.getByLabel("Email").fill("priya@fixture.local");
  await page.getByLabel("Password").fill("fixture-household-2026");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/home$/);
});

test("every page carries the security headers", async ({ request }) => {
  const headers = (await request.get("/")).headers();
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["content-security-policy"]).toContain("object-src 'none'");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["x-frame-options"]).toBe("DENY");
});

test("the health check says only whether it is healthy", async ({ request }) => {
  expect(Object.keys(await (await request.get("/api/health")).json()).sort()).toEqual(["migrations", "ok"]);
});

test("a confirmation link opened signed out asks for a sign-in, and confirms nothing", async ({ page, context }) => {
  const email = `e2e.sec.confirm.${Date.now()}@fixture.local`;
  await page.goto("/sign-up?role=cleaner");
  await page.getByLabel("Your name").fill("Sec Testwood");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mobile number").fill("07700 900654");
  await page.getByLabel("Password").fill("fixture-e2e-2026");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/account\?welcome=1/);

  const { row } = await import("./support");
  const { body } = row<{ body: string }>("SELECT body FROM email_outbox WHERE to_email = ? AND kind = 'email-verify' ORDER BY created_at DESC LIMIT 1", email);
  const link = body.match(/https?:\/\/\S+?(\/verify-email\?token=\S+)/)?.[1];
  expect(link).toBeTruthy();

  await context.clearCookies();
  await page.goto(link!);
  await expect(page.getByText("Sign in to confirm.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Confirm my email" })).toHaveCount(0);
  expect(row<{ email_verified_at: string | null }>("SELECT email_verified_at FROM users WHERE email = ?", email).email_verified_at).toBeNull();
});
