import { expect, test } from "@playwright/test";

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
