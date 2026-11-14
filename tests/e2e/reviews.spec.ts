import { CONSENT_NO } from "./consent";
import { expect, test, type Browser, type Locator, type Page } from "@playwright/test";
import { moveVisit, row, rows, runPaymentRound, signIn } from "./support";

/**
 * Verified reviews, end to end, on the offline Stripe test double: a household books a pro, two of its visits are paid
 * for, it is asked for a review once and leaves one, the score shows on the pro's tile and profile to someone not
 * signed in, the admin hides it with a reason, and it is gone. Visits are moved in time in the database so the payment
 * round has something due; everything else goes through the pages.
 * Needs the seed (agnieszka@fixture.local, approved, in B15, free Tuesday mornings; the admin) and a server started
 * with REVIEWS_PUBLIC=1: playwright.config.ts sets it for a server the suite starts, and a warm dev server needs it in
 * .env.local for the run. The score expected on the tile is worked out from the database, so reviews left by an
 * earlier run, or by hand, do not make this one fail.
 */
test.describe.configure({ mode: "serial" });

const PRO = { email: "agnieszka@fixture.local", password: "fixture-cleaner-2026" };
const ADMIN = { email: "admin@fixture.local", password: "fixture-admin-2026" };
const HOUSEHOLD = { name: "Riley Testwood", short: "Riley T.", email: `e2e.review.${Date.now()}@fixture.local`, password: "fixture-e2e-2026" };
const WORDS = `On time both weeks and the oven has never been cleaner. Run ${Date.now()}.`;
const SEARCH = "/find?service=cleaning&postcode=B15%202TT&slots=2am";

let household: Page;
let pro: Page;
let admin: Page;
let proId = "";
let introId = "";
let visitIds: string[] = [];
let reviewId = "";

/** The pro's score as the app should print it, from the reviews the admin has not hidden. Null with none. */
function expectedScore(): string | null {
  const t = row<{ n: number; total: number | null }>(
    "SELECT COUNT(*) AS n, SUM(r.rating) AS total FROM reviews r JOIN introductions i ON i.id = r.introduction_id WHERE r.hidden = 0 AND i.cleaner_id = ?",
    proId,
  );
  if (!t.n) return null;
  const average = Math.round((Number(t.total) / t.n) * 10) / 10;
  return `${average.toFixed(1)} out of 5 from ${t.n} ${t.n === 1 ? "review" : "reviews"}`;
}

const runRound = () => runPaymentRound(admin);

/** Holds a visit, then lets its window pass, so the round captures it: the visit is paid for. */
async function payFor(visitId: string) {
  moveVisit(visitId, 48);
  await runRound();
  expect(row<{ status: string }>("SELECT status FROM visits WHERE id = ?", visitId).status).toBe("confirmed");
  moveVisit(visitId, -5);
  await runRound();
  expect(row<{ status: string }>("SELECT status FROM visits WHERE id = ?", visitId).status).toBe("completed");
}

/** Someone not signed in, looking at the list and the profile: what the public sees. */
async function asVisitor<T>(browser: Browser, baseURL: string, fn: (page: Page) => Promise<T>): Promise<T> {
  const context = await browser.newContext({ baseURL, storageState: { cookies: [CONSENT_NO], origins: [] } });
  try {
    return await fn(await context.newPage());
  } finally {
    await context.close();
  }
}

const tile = (page: Page) => page.locator("article", { hasText: "Agnieszka N." });
/** The score tiles are radios hidden behind their labels, so the label is what a person presses. */
const pick = (panel: Locator, score: number) => panel.locator("label", { has: panel.page().locator(`input[name="rating"][value="${score}"]`) }).click();
const reviewAsks = () => rows<{ body: string; subject: string }>("SELECT subject, body FROM email_outbox WHERE kind = 'review-ask' AND to_email = ?", HOUSEHOLD.email);

test.beforeAll(async ({ browser }) => {
  const open = async () => (await browser.newContext({ storageState: { cookies: [CONSENT_NO], origins: [] } })).newPage();
  household = await open();
  pro = await open();
  admin = await open();
  await signIn(pro, PRO.email, PRO.password);
  await signIn(admin, ADMIN.email, ADMIN.password);
  proId = row<{ id: string }>("SELECT id FROM users WHERE email = ?", PRO.email).id;

  // The suite is about reviews being shown; say so plainly if this server has them switched off.
  await admin.goto(`/admin/pros/${proId}`);
  const off = await admin.getByText("REVIEWS_PUBLIC is off").count();
  if (off) throw new Error("This server has reviews switched off. Start it with REVIEWS_PUBLIC=1 (in .env.local for a warm dev server) and run again.");

  // Payouts on, or no hold can be placed. A second run finds her set up already.
  await pro.goto("/account");
  const start = pro.locator("#payouts").getByRole("button", { name: /Set up payouts with Stripe|Continue with Stripe/ });
  if (await start.isVisible()) {
    await start.click();
    await pro.getByRole("button", { name: "Finish onboarding" }).click();
    await expect(pro.getByText("Payouts are on.")).toBeVisible();
  }
});

test("a household books a pro, and with no visit paid for there is nothing to review", async () => {
  await household.goto("/sign-up?role=household");
  await household.getByLabel("Your name").fill(HOUSEHOLD.name);
  await household.getByLabel("Email").fill(HOUSEHOLD.email);
  await household.getByLabel("Mobile number").fill("07700 900457");
  await household.getByLabel("Postcode").fill("B15 2TT");
  await household.getByLabel("Password").fill(HOUSEHOLD.password);
  await household.getByRole("button", { name: "Create account" }).click();
  await expect(household).toHaveURL(/\/find\?welcome=1/);
  await household.locator("label", { has: household.locator('input[name="slots"][value="2am"]') }).click();
  await household.getByRole("button", { name: "See who is free" }).click();
  await expect(household).toHaveURL(/\/find\?service=cleaning$/);

  await household.goto(`/pros/${proId}?service=cleaning`);
  await household.getByRole("button", { name: "Book with obligation to pay" }).click();
  await expect(household).toHaveURL(/\/introductions\/[a-z0-9]+\?sent=1/);
  introId = new URL(household.url()).pathname.split("/").pop()!;

  await pro.goto(`/introductions/${introId}`);
  await pro.getByRole("button", { name: "Accept" }).click();
  await expect(pro).toHaveURL(/accepted=1/);
  visitIds = rows<{ id: string }>("SELECT id FROM visits WHERE introduction_id = ? AND cover_for IS NULL ORDER BY starts_at", introId).map((v) => v.id);
  expect(visitIds.length).toBeGreaterThanOrEqual(3);

  // Accepted, and a visit held on the card, is still not a visit that happened.
  moveVisit(visitIds[0]!, 48);
  await runRound();
  await household.goto(`/introductions/${introId}`);
  await expect(household.locator(`[data-visit-id="${visitIds[0]}"]`)).toContainText("Confirmed");
  await expect(household.locator("#review")).toHaveCount(0);
});

test("once a visit is paid for, the household is asked on the introduction", async () => {
  await payFor(visitIds[0]!);
  await household.goto(`/introductions/${introId}`);
  await expect(household.getByRole("heading", { name: "Review Agnieszka" })).toBeVisible();
  await expect(household.locator("#review")).toContainText(`Your name appears as ${HOUSEHOLD.short} on Agnieszka's profile`);
  // One paid visit is not yet the moment for the email.
  expect(reviewAsks()).toEqual([]);
  // The pro has nothing to read, and no form of their own.
  await pro.goto(`/introductions/${introId}`);
  await expect(pro.locator("#review")).toHaveCount(0);
});

test("as the second visit is paid for, the household gets one plain email asking, with no reward in it", async () => {
  await payFor(visitIds[1]!);
  const asks = reviewAsks();
  expect(asks).toHaveLength(1);
  expect(asks[0]!.subject).toBe("How have your visits with Agnieszka been?");
  expect(asks[0]!.body).toContain(`/introductions/${introId}#review`);
  expect(asks[0]!.body).toContain("There is no reward for reviewing");
  // A third paid visit does not ask again.
  await payFor(visitIds[2]!);
  expect(reviewAsks()).toHaveLength(1);
});

test("a review needs a score, and keeps the words through the refusal", async () => {
  await household.goto(`/introductions/${introId}`);
  const panel = household.locator("#review");
  await panel.getByLabel("In your words").fill(WORDS);
  await panel.getByRole("button", { name: "Leave review" }).click();
  await expect(panel.getByText("Choose a score from 1 to 5")).toBeVisible();
  await expect(panel.getByLabel("In your words")).toHaveValue(WORDS);
  expect(rows("SELECT id FROM reviews WHERE introduction_id = ?", introId)).toEqual([]);
});

test("the household leaves its review, and it shows on the pro's tile and profile to someone not signed in", async ({ browser, baseURL }) => {
  const panel = household.locator("#review");
  await pick(panel, 5);
  await panel.getByRole("button", { name: "Leave review" }).click();
  await expect(household).toHaveURL(/reviewed=1/);
  await expect(household.getByText("Review saved.")).toBeVisible();
  await expect(household.getByRole("heading", { name: "Your review of Agnieszka" })).toBeVisible();
  await expect(household.locator('#review input[name="rating"][value="5"]')).toBeChecked();

  const saved = row<{ id: string; rating: number; body: string; hidden: number }>("SELECT id, rating, body, hidden FROM reviews WHERE introduction_id = ?", introId);
  expect(saved).toMatchObject({ rating: 5, body: WORDS, hidden: 0 });
  reviewId = saved.id;
  // Already reviewed, so the email that went after the second visit stays the only one.
  expect(reviewAsks()).toHaveLength(1);

  const score = expectedScore();
  expect(score).not.toBeNull();
  await asVisitor(browser, baseURL!, async (page) => {
    await page.goto(SEARCH);
    await expect(tile(page)).toContainText(score!);
    // Never a row of five stars to fill in: one glyph beside the number.
    await expect(tile(page).locator("[data-score] svg")).toHaveCount(1);

    await page.goto(`/pros/${proId}?service=cleaning&postcode=B15%202TT`);
    const reviews = page.locator("#reviews");
    await expect(reviews).toContainText(score!);
    const mine = reviews.locator(`[data-review-id="${reviewId}"]`);
    await expect(mine).toContainText("5 out of 5");
    await expect(mine).toContainText(WORDS);
    // The reviewer by first name and initial, as pros are shown to someone not signed in.
    await expect(mine).toContainText(HOUSEHOLD.short);
    await expect(page.getByText(HOUSEHOLD.name)).toHaveCount(0);
  });

  // The pro can read what was written about them.
  await pro.goto(`/introductions/${introId}`);
  await expect(pro.locator("#review")).toContainText(WORDS);
});

test("the household changes its review, and there is still one", async ({ browser, baseURL }) => {
  await household.goto(`/introductions/${introId}`);
  const panel = household.locator("#review");
  await pick(panel, 4);
  await panel.getByRole("button", { name: "Save changes" }).click();
  await expect(household).toHaveURL(/reviewed=1/);
  expect(rows<{ rating: number }>("SELECT rating FROM reviews WHERE introduction_id = ?", introId)).toEqual([{ rating: 4 }]);
  const score = expectedScore();
  await asVisitor(browser, baseURL!, async (page) => {
    await page.goto(SEARCH);
    await expect(tile(page)).toContainText(score!);
  });
});

test("a household cannot review an introduction that is not its own", async () => {
  const other = row<{ id: string }>("SELECT id FROM introductions WHERE household_id <> (SELECT household_id FROM introductions WHERE id = ?) LIMIT 1", introId).id;
  const before = rows("SELECT id FROM reviews WHERE introduction_id = ?", other).length;
  await household.goto(`/introductions/${introId}`);
  const panel = household.locator("#review");
  // A forged request: the household's own form, with the introduction it names swapped on the way to the server for
  // someone else's. Changing the field in the page is not enough of a test: the page puts its own value back.
  let forged = 0;
  await household.route("**/introductions/**", async (route) => {
    const body = route.request().postData();
    if (route.request().method() !== "POST" || !body?.includes(introId)) return route.continue();
    forged++;
    await route.continue({ postData: body.split(introId).join(other) });
  });
  await pick(panel, 1);
  await panel.getByRole("button", { name: "Save changes" }).click();
  await expect(panel.getByText("That introduction is not yours to review.")).toBeVisible();
  expect(rows("SELECT id FROM reviews WHERE introduction_id = ?", other)).toHaveLength(before);
  expect(forged).toBe(1);
  await household.unroute("**/introductions/**");
  expect(row<{ rating: number }>("SELECT rating FROM reviews WHERE introduction_id = ?", introId).rating).toBe(4);
});

test("the admin hides the review with a reason, and it is gone from the tile and the profile", async ({ browser, baseURL }) => {
  await admin.goto(`/admin/pros/${proId}`);
  const item = admin.locator(`#reviews [data-review-id="${reviewId}"]`);
  await expect(item).toContainText(WORDS);
  await expect(item).toContainText(HOUSEHOLD.name);
  await expect(item).toContainText("Shown");

  // No reason, no hiding.
  await item.getByRole("button", { name: /^Hide/ }).click();
  await expect(item.getByText("Say why it is being hidden")).toBeVisible();
  expect(row<{ hidden: number }>("SELECT hidden FROM reviews WHERE id = ?", reviewId).hidden).toBe(0);

  await item.getByLabel("Reason for hiding").fill("End-to-end run: hidden to check that it goes.");
  await item.getByRole("button", { name: /^Hide/ }).click();
  await expect(admin).toHaveURL(/review=hidden/);
  await expect(admin.getByText("Review hidden.")).toBeVisible();
  await expect(admin.locator(`#reviews [data-review-id="${reviewId}"]`)).toContainText("Hidden by Fixture");
  expect(row<{ hidden: number; hidden_reason: string }>("SELECT hidden, hidden_reason FROM reviews WHERE id = ?", reviewId)).toMatchObject({
    hidden: 1,
    hidden_reason: "End-to-end run: hidden to check that it goes.",
  });

  const score = expectedScore();
  await asVisitor(browser, baseURL!, async (page) => {
    await page.goto(SEARCH);
    await expect(tile(page)).toBeVisible();
    if (score) await expect(tile(page)).toContainText(score);
    // With no review left to show there is no score and no star: the tile says what else is true.
    else await expect(tile(page).locator("[data-score]")).toHaveCount(0);

    await page.goto(`/pros/${proId}?service=cleaning&postcode=B15%202TT`);
    await expect(page.locator("#reviews")).toBeVisible();
    await expect(page.locator(`[data-review-id="${reviewId}"]`)).toHaveCount(0);
    await expect(page.getByText(WORDS)).toHaveCount(0);
    if (!score) await expect(page.locator("#reviews")).toContainText("No reviews yet.");
  });

  // The household is told, and the pro no longer sees it.
  await household.goto(`/introductions/${introId}`);
  await expect(household.locator("#review")).toContainText("Hidden by Fixture");
  await pro.goto(`/introductions/${introId}`);
  await expect(pro.locator("#review")).toHaveCount(0);
});

test("only the admin can hide a review: the page that lists them is shut to everyone else", async () => {
  const res = await household.request.get(`/admin/pros/${proId}`);
  expect(await res.text()).not.toContain(WORDS);
});
