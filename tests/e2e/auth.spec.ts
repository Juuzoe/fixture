import { expect, test, type Page } from "@playwright/test";
import { ADMIN_ADDRESSES } from "./admin-addresses";

/**
 * Sign-up makes households and pros and nothing else, whatever address is typed: the admin is made on the server with
 * `npm run admin:create`. The addresses are this run's ADMIN_EMAILS on a server the config starts (see admin-addresses.ts);
 * on a reused server they are plain addresses, and the roles are checked all the same.
 */
test.describe("sign-up never makes an admin", () => {
  test("an admin's address signs up as the household it asked to be", async ({ page }) => {
    await page.goto("/sign-up?role=household");
    await fillSignUp(page, ADMIN_ADDRESSES.household);
    await page.getByLabel("Postcode").fill("B15 2TT");
    await page.getByRole("button", { name: "Create account" }).click();
    await expectNotAdmin(page);
  });

  test("an admin's address signs up as the pro it asked to be", async ({ page }) => {
    await page.goto("/sign-up?role=cleaner");
    await fillSignUp(page, ADMIN_ADDRESSES.pro);
    await page.getByRole("button", { name: "Create account" }).click();
    await expectNotAdmin(page);
  });

  test("a hand-made request for the admin role is refused", async ({ page }) => {
    await page.goto("/sign-up?role=household");
    await fillSignUp(page, `e2e.forged.${Date.now()}@fixture.local`);
    await page.getByLabel("Postcode").fill("B15 2TT");
    // The form offers household and pro; post "admin" anyway, as a forged request would.
    await page.locator('input[name="role"][value="household"]').evaluate((el: HTMLInputElement) => (el.value = "admin"));
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Choose whether you need help at home or you are a pro" })).toBeVisible();
    await expect(page).toHaveURL(/\/sign-up/);
  });
});

test.describe("sign-in is rate-limited", () => {
  // An address of its own, so these attempts count against nothing else in the run.
  test.use({ extraHTTPHeaders: { "x-forwarded-for": `10.250.${Math.floor(Math.random() * 254)}.${1 + Math.floor(Math.random() * 254)}` } });

  test("eight wrong passwords for one email, then the ninth try is turned away", async ({ page }) => {
    const email = `e2e.guessed.${Date.now()}@fixture.local`;
    await page.goto("/sign-in");
    const submit = page.getByRole("button", { name: "Sign in" });
    for (let i = 1; i <= 9; i++) {
      await page.getByLabel("Email").fill(email);
      await page.getByLabel("Password").fill(`wrong-guess-${i}`);
      // Wait for the server's answer and the re-render, so each try is counted before the next is typed.
      const answered = page.waitForResponse((r) => r.request().method() === "POST" && r.url().includes("/sign-in"));
      await submit.click();
      await answered;
      await expect(submit).not.toHaveAttribute("aria-busy", "true");
      // Scoped to the form: Next's route announcer is an alert too.
      await expect(page.locator("form").getByRole("alert")).toContainText(i <= 8 ? "That email and password do not match." : "Too many attempts.");
    }
  });
});

async function fillSignUp(page: Page, email: string) {
  await page.getByLabel("Your name").fill("Ada Testwood");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mobile number").fill("07700 900789");
  await page.getByLabel("Password").fill("fixture-e2e-2026");
}

async function expectNotAdmin(page: Page) {
  // An admin would have gone straight to /admin; a household lands on Find a pro and a pro on their profile, to finish setting up.
  await expect(page).toHaveURL(/\/(find|account)\?welcome=1/);
  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "This page is for the Fixture admin." })).toBeVisible();
}
