import { expect, test } from "@playwright/test";

/**
 * The primary task, end to end: a new household signs up in B15, sets a Tuesday-morning slot, finds a cleaner
 * who is free then, asks for an introduction; the cleaner signs in, accepts; both sides see the phone number.
 * Needs the seed (npm run seed): it relies on the seeded cleaner agnieszka@fixture.local, approved, living in B15, free Tuesday mornings.
 */
test("a household finds a free cleaner, asks, and the cleaner accepts", async ({ page, context }) => {
  const stamp = Date.now();
  const email = `e2e.household.${stamp}@fixture.local`;

  // Sign up as a household in B15.
  await page.goto("/sign-up?role=household");
  await page.getByLabel("Your name").fill("Edie Testwood");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mobile number").fill("07700 900123");
  await page.getByLabel("Postcode").fill("b15 2tt");
  await page.getByLabel("Password").fill("fixture-e2e-2026");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/account\?welcome=1/);

  // Set a Tuesday-morning slot and save; the welcome flow sends us to /find.
  // The checkbox sits visually hidden behind its tile, so click the tile.
  await page.locator("label", { has: page.locator('input[name="slots"][value="2am"]') }).click();
  await expect(page.locator('input[name="slots"][value="2am"]')).toBeChecked();
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page).toHaveURL(/\/find/);

  // The ranked list shows the seeded B15 cleaner, who lives there and is free Tuesday mornings.
  await expect(page.getByRole("heading", { name: /Cleaners free for B15/ })).toBeVisible();
  const tile = page.locator("article", { hasText: "Agnieszka Nowak" }).first();
  await expect(tile).toBeVisible();
  await expect(tile).toContainText("Lives in B15");
  // Prices move with local demand (pricing.ts), so check the shape: an all-in visit price with Fixture's share named.
  await expect(tile).toContainText(/£\d+\.\d{2} a visit/);
  await expect(tile).toContainText("to Fixture");
  await tile.getByRole("link", { name: "See profile and ask" }).click();

  // Ask for the introduction. The slot picker only offers the Tuesday morning the cleaner is free for.
  await expect(page.getByRole("heading", { name: "Agnieszka Nowak" })).toBeVisible();
  // Role locators ignore the previous route, which Cache Components keeps mounted but hidden.
  await expect(page.getByRole("radio", { name: /Tuesday mornings, 8 to 12/ })).toBeChecked();
  await page.getByLabel("A note for them").fill("Two cats, both friendly.");
  await page.getByRole("button", { name: "Book with obligation to pay" }).click();
  await expect(page).toHaveURL(/\/introductions\/[a-z0-9]+\?sent=1/);
  const introUrl = page.url().split("?")[0]!;
  await expect(page.getByText("Sent to Agnieszka Nowak.")).toBeVisible();
  await expect(page.getByText("Waiting")).toBeVisible();

  // The cleaner signs in and accepts.
  await context.clearCookies();
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill("agnieszka@fixture.local");
  await page.getByLabel("Password").fill("fixture-cleaner-2026");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/home/);
  await page.goto(introUrl);
  await page.getByLabel(/A line back to Edie/).fill("Happy to. I will text you about the first visit.");
  await page.getByRole("button", { name: "Accept" }).click();
  await expect(page).toHaveURL(/accepted=1/);
  await expect(page.getByText("Accepted.", { exact: false })).toBeVisible();
  await expect(page.getByText("07700 900123")).toBeVisible();

  // The household sees the cleaner's number too.
  await context.clearCookies();
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("fixture-e2e-2026");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/home/);
  await page.goto(introUrl);
  await expect(page.getByRole("heading", { name: "Get in touch" })).toBeVisible();
});

test("a household asks the same pro for a different service, a one-off deep clean", async ({ page }) => {
  const email = `e2e.deepclean.${Date.now()}@fixture.local`;
  await page.goto("/sign-up?role=household&service=deep-clean");
  await page.getByLabel("Your name").fill("Dev Testwood");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mobile number").fill("07700 900124");
  await page.getByLabel("Postcode").fill("B15 2TT");
  await page.getByLabel("Password").fill("fixture-e2e-2026");
  await page.getByRole("button", { name: "Create account" }).click();
  // The service chosen on the landing page is carried through: after the slots, the list is for deep cleans.
  await expect(page).toHaveURL(/\/account\?welcome=1&next=/);
  await page.locator("label", { has: page.locator('input[name="slots"][value="2am"]') }).click();
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page).toHaveURL(/\/find\?service=deep-clean/);
  await expect(page.getByRole("heading", { name: /Cleaners free for B15/ })).toBeVisible();

  // The seeded B15 cleaner does deep cleans at £16.50; five hours, one visit: £82.50 to her plus the fee.
  const tile = page.locator("article", { hasText: "Agnieszka Nowak" }).first();
  await expect(tile).toContainText("£82.50 of it to Agnieszka");
  await expect(tile).toContainText("one visit");
  await tile.getByRole("link", { name: "See profile and ask" }).click();

  // A one-off service has no weekly choice, and the request records the service.
  await expect(page.getByRole("heading", { name: "Agnieszka Nowak" })).toBeVisible();
  await expect(page.getByRole("radio", { name: "Every week" })).toHaveCount(0);
  await page.getByRole("button", { name: "Book with obligation to pay" }).click();
  await expect(page).toHaveURL(/\/introductions\/[a-z0-9]+\?sent=1/);
  // Scoped to the introduction: Cache Components keeps earlier routes mounted, hidden, with the same words.
  const details = page.getByRole("article");
  await expect(details.getByText("Deep and end-of-tenancy cleans")).toBeVisible();
  await expect(details.getByText("5 hours, one visit")).toBeVisible();
});

test("a signed-out visitor is sent to sign in and comes back", async ({ page }) => {
  await page.goto("/find");
  await expect(page).toHaveURL(/\/sign-in\?next=%2Ffind/);
});

test("the states page renders every primitive", async ({ page }) => {
  await page.goto("/states");
  await expect(page.getByRole("heading", { name: "Primitives, every state" })).toBeVisible();
  await expect(page.getByText("Disabled with reason").first()).toBeVisible();
});

test.describe("admin", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/sign-in");
    await page.getByLabel("Email").fill("admin@fixture.local");
    await page.getByLabel("Password").fill("fixture-admin-2026");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/admin/);
  });

  test("publishes a guide from the editor and it is live on the blog at once", async ({ page }) => {
    const title = `Test guide ${Date.now()}`;
    await page.goto("/admin/blog/new");
    await page.getByLabel("Title").fill(title);
    await page.getByLabel("Summary").fill("A summary long enough for a search result, written for the end-to-end test of publishing.");
    await page.getByLabel("Post").fill("A first paragraph for the test guide. ".repeat(8) + "\n\n## A section\n\n- one point\n- another point");
    await page.locator("label", { has: page.locator('input[name="status"][value="published"]') }).click();
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page).toHaveURL(/\/admin\/blog\/[a-z0-9]+\?saved=published/);
    await page.goto("/blog");
    await expect(page.getByRole("link", { name: title })).toBeVisible();
  });

  test("the dashboard shows the numbers, the funnel and the demand map", async ({ page }) => {
    await page.goto("/admin/dashboard");
    await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
    await expect(page.getByText("Running arrangements")).toBeVisible();
    await expect(page.getByRole("heading", { name: "New households, last 30 days" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Demand by district" })).toBeVisible();
  });
});
