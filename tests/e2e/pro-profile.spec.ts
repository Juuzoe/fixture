import { expect, test } from "@playwright/test";
import { row } from "./support";

// A 1x1 PNG. The server makes every photo a 640-pixel square, so the smallest real image will do.
const PIXEL = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");

test("a new pro's profile keeps every tick through a failed save, then goes on to the week view", async ({ page }) => {
  const email = `e2e.pro.${Date.now()}@fixture.local`;
  await page.goto("/sign-up?role=cleaner");
  await page.getByLabel("Your name").fill("Pat Testwood");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mobile number").fill("07700 900127");
  await page.getByLabel("Password").fill("fixture-e2e-2026");
  await page.getByLabel("How did you hear about Fixture?").selectOption("friend");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/account\?welcome=1/);
  expect(row<{ heard_from: string }>("SELECT heard_from FROM users WHERE email = ?", email).heard_from).toBe("friend");

  // Everything but the headline: districts, a window, a service and the home district.
  const form = page.locator("form", { has: page.locator('[name="headline"]') });
  await form.getByLabel("One line households read first").fill("Too short");
  await form.locator("label", { has: page.locator('input[name="services"][value="cleaning"]') }).click();
  await form.getByLabel("Your own district").selectOption("B76");
  await form.locator("label", { has: page.locator('input[name="districts"][value="B73"]') }).click();
  await form.locator("label", { has: page.locator('input[name="slots"][value="3pm"]') }).click();
  await form.getByRole("button", { name: "Save changes" }).click();

  // The headline is sent back, and nothing else was lost: the reset after a failed save used to clear the ticks.
  await expect(page.getByText("A line households will read first, 10 characters or more")).toBeVisible();
  await expect(form.locator('input[name="districts"][value="B73"]')).toBeChecked();
  await expect(form.locator('input[name="slots"][value="3pm"]')).toBeChecked();
  await expect(form.getByLabel("Your own district")).toHaveValue("B76");
  await expect(form.locator('input[name="services"][value="cleaning"]')).toBeChecked();

  await form.getByLabel("One line households read first").fill("Careful, on time, and I bring my own kit.");
  await form.getByRole("button", { name: "Save changes" }).click();
  await expect(page).toHaveURL(/\/home\?profile=sent/);
  await expect(page.getByText("Profile sent. Next, we vet it.")).toBeVisible();

  // The photo: chosen, saved, served to its own pro while they are being vetted.
  await page.goto("/account#photo");
  await page.locator('input[name="photo"]').setInputFiles({ name: "me.png", mimeType: "image/png", buffer: PIXEL });
  await page.getByRole("button", { name: "Save photo" }).click();
  await expect(page.getByText("Photo saved.")).toBeVisible();
  const src = await page.locator("#photo img").getAttribute("src");
  expect(src).toMatch(/^\/api\/photos\/[a-z0-9]+\?v=\d+$/);
  const res = await page.request.get(src!);
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toBe("image/webp");
  // Not approved yet, so nobody else sees it.
  const stranger = await page.context().browser()!.newContext();
  expect((await stranger.request.get(new URL(src!, page.url()).toString())).status()).toBe(404);
  await stranger.close();

  // The name menu holds the account's places; the logo goes back to the main site.
  await page.getByRole("button", { name: /Account menu for Pat Testwood/ }).or(page.locator("summary", { hasText: "Pat" })).first().click();
  await expect(page.getByRole("link", { name: "Your profile" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Change your photo" })).toBeVisible();
  await page.getByRole("link", { name: "Fixture’s main site" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("link", { name: "Your week" })).toBeVisible();
});

test("Your details keeps its windows through a failed save, as the pro profile does", async ({ page }) => {
  await page.goto("/sign-up?role=household");
  await page.getByLabel("Your name").fill("Rue Testwood");
  await page.getByLabel("Email").fill(`e2e.home.${Date.now()}@fixture.local`);
  await page.getByLabel("Mobile number").fill("07700 900128");
  await page.getByLabel("Postcode").fill("B15 2TT");
  await page.getByLabel("Password").fill("fixture-e2e-2026");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/find\?welcome=1/);

  await page.goto("/account");
  const form = page.locator("form", { has: page.locator('[name="address_line"]') });
  await form.locator("label", { has: page.locator('input[name="slots"][value="5pm"]') }).click();
  await form.getByLabel("Postcode").fill("not a postcode");
  await form.getByRole("button", { name: "Save changes" }).click();
  await expect(form.getByRole("alert").first()).toContainText(/postcode/i);
  await expect(form.locator('input[name="slots"][value="5pm"]')).toBeChecked();
  await expect(form.getByLabel("Postcode")).toHaveValue("not a postcode");
});
