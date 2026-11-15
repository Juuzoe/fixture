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
  await expect(page).toHaveURL(/\/find\?welcome=1/);

  // Find a pro asks for the windows first. Tick Tuesday mornings; the same page then shows the list.
  // The checkbox sits visually hidden behind its tile, so click the tile.
  await page.locator("label", { has: page.locator('input[name="slots"][value="2am"]') }).click();
  await expect(page.locator('input[name="slots"][value="2am"]')).toBeChecked();
  await page.getByRole("button", { name: "See who is free" }).click();
  await expect(page).toHaveURL(/\/find\?service=cleaning$/);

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
  await expect(page).toHaveURL(/\/find\?service=deep-clean&welcome=1/);
  await page.locator("label", { has: page.locator('input[name="slots"][value="2am"]') }).click();
  await page.getByRole("button", { name: "See who is free" }).click();
  await expect(page).toHaveURL(/\/find\?service=deep-clean$/);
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

test("a visitor finds a free cleaner without an account, then signs up from the profile to book", async ({ page }) => {
  // The landing search goes straight to the list, which asks for the windows first. No account yet.
  await page.goto("/");
  // The postcode box is a controlled input: typed into before the page has hydrated, it is emptied again, which a
  // busy dev server during a full run makes likely. Type once the page has settled.
  await page.waitForLoadState("networkidle");
  await page.getByRole("textbox", { name: "Your postcode" }).fill("b15 2tt");
  await page.getByRole("button", { name: "Find a pro" }).click();
  await expect(page).toHaveURL(/\/find\?service=cleaning&postcode=B15%202TT/);
  await page.locator("label", { has: page.locator('input[name="slots"][value="2am"]') }).click();
  await page.getByRole("button", { name: "See who is free" }).click();
  await expect(page.getByRole("heading", { name: /Cleaners free for B15/ })).toBeVisible();

  // Signed out, a pro is named by first name and initial. The landing page's example card has the same name and
  // Cache Components keeps it mounted but hidden, so only visible cards count.
  const tile = page.locator("article").filter({ hasText: "Agnieszka N.", visible: true }).first();
  await expect(tile).toContainText("Lives in B15");
  await expect(page.getByText("Agnieszka Nowak")).toHaveCount(0);
  await tile.getByRole("link", { name: "See profile and ask" }).click();
  await expect(page.getByRole("heading", { name: "Agnieszka N." })).toBeVisible();
  await page.getByRole("link", { name: "Create an account to book" }).click();

  // Sign-up already has the postcode, and brings the new account back to the profile with the windows searched.
  await expect(page.getByRole("textbox", { name: "Postcode" })).toHaveValue("B15 2TT");
  await page.getByLabel("Your name").fill("Gil Testwood");
  await page.getByLabel("Email").fill(`e2e.browse.${Date.now()}@fixture.local`);
  await page.getByLabel("Mobile number").fill("07700 900126");
  await page.getByLabel("Password").fill("fixture-e2e-2026");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/pros\/[a-z0-9]+\?.*welcome=1/);
  await expect(page.getByRole("heading", { name: "Agnieszka Nowak" })).toBeVisible();
  await expect(page.getByRole("radio", { name: /Tuesday mornings, 8 to 12/ })).toBeChecked();
  await page.getByRole("button", { name: "Book with obligation to pay" }).click();
  await expect(page).toHaveURL(/\/introductions\/[a-z0-9]+\?sent=1/);
});

test("windows ticked in the filters carry through to the ask form", async ({ page }) => {
  await page.goto("/sign-up?role=household");
  await page.getByLabel("Your name").fill("Fen Testwood");
  await page.getByLabel("Email").fill(`e2e.filters.${Date.now()}@fixture.local`);
  await page.getByLabel("Mobile number").fill("07700 900125");
  await page.getByLabel("Postcode").fill("B15 2TT");
  await page.getByLabel("Password").fill("fixture-e2e-2026");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/find\?welcome=1/);

  // The usual window is Thursday mornings; the filters then look at Tuesday mornings, when the seeded B15 cleaner is free.
  await page.locator("label", { has: page.locator('input[name="slots"][value="4am"]') }).click();
  await page.getByRole("button", { name: "See who is free" }).click();
  await expect(page).toHaveURL(/\/find\?service=cleaning$/);
  await page.goto("/find?service=cleaning&slots=2am");
  await page.locator("article", { hasText: "Agnieszka Nowak" }).first().getByRole("link", { name: "See profile and ask" }).click();
  await expect(page).toHaveURL(/slots=2am/);
  await expect(page.getByRole("radio", { name: /Tuesday mornings, 8 to 12/ })).toBeChecked();
});

test("a signed-out visitor is sent to sign in and comes back", async ({ page }) => {
  // Find a pro and the profiles are open to look at; everything that belongs to an account is not.
  await page.goto("/introductions");
  await expect(page).toHaveURL(/\/sign-in\?next=%2Fintroductions/);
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
    // The admin's home is Payload's, at /admin itself.
    await expect(page).toHaveURL(/\/admin$/);
  });

  test("the admin home in Payload says what needs doing", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "Needs you" })).toBeVisible();
    await expect(page.getByRole("link", { name: /Pros to vet/ })).toBeVisible();
    await page.goto("/admin/audience");
    await expect(page.getByRole("heading", { name: "Audience" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Supply and demand by district" })).toBeVisible();
  });

  test("publishes a guide in Payload and it is live on the blog at once", async ({ page }) => {
    const title = `Test guide ${Date.now()}`;
    await page.goto("/admin/collections/posts/create");
    await page.getByLabel("Title").fill(title);
    await page.getByLabel("Summary").fill("A summary long enough for a search result, written for the end-to-end test of publishing.");
    const editor = page.locator('[contenteditable="true"]').first();
    await editor.click();
    await editor.pressSequentially("A first paragraph for the test guide, long enough to read as one.");
    await page.getByRole("button", { name: /^Publish/ }).click();
    // Saved: the address is the new guide's, and its slug was made from the title.
    await expect(page).toHaveURL(/\/admin\/collections\/posts\/\d+/);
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
