import { CONSENT_NO } from "./consent";
import { expect, test, type Page } from "@playwright/test";
import { moveVisit, row, runPaymentRound, signIn } from "./support";

/**
 * From the security audit of 15 November 2026, run 3: saving a card tried every hold the household's card could not
 * make, at once, outside the payment round's pacing. Saving the same card again and again was a new authorisation
 * attempt on that card each time, on the platform's account and in the pro's name. Now a declined card is tried no
 * faster than the round tries it (once a day), whoever asks, and only a different card is tried at once.
 * On the offline Stripe test double, with its card that saves and then declines every hold (4000 0000 0000 0341, hold-declined).
 * Needs the seed: agnieszka@fixture.local, approved, in B15, free Tuesday mornings; and the admin.
 */
test.describe.configure({ mode: "serial" });

const PRO = { email: "agnieszka@fixture.local", password: "fixture-cleaner-2026" };
const ADMIN = { email: "admin@fixture.local", password: "fixture-admin-2026" };
/** A test card tile: the input is hidden behind its label, which is what a person clicks. */
const tile = (page: Page, card: "hold-declined" | "visa") => page.locator("label", { has: page.locator(`input[name="testCard"][value="${card}"]`) });

type HoldRow = { status: string; problem: string | null; hold_attempts: number };
const hold = (id: string) => row<HoldRow>("SELECT status, problem, hold_attempts FROM visits WHERE id = ?", id);
/** Payment intents the double was asked to create for this visit: each one an authorisation attempt on the card. */
const attempts = (id: string) =>
  row<{ n: number }>("SELECT COUNT(*) AS n FROM stripe_test_double WHERE kind = 'payment_intent' AND json_extract(body, '$.metadata.visit_id') = ?", id).n;

let household: Page;
let pro: Page;
let admin: Page;
const householdEmail = `e2e.pacing.${Date.now()}@fixture.local`;
let introId = "";
let visitId = "";

test.beforeAll(async ({ browser }) => {
  const open = async () => (await browser.newContext({ storageState: { cookies: [CONSENT_NO], origins: [] } })).newPage();
  household = await open();
  pro = await open();
  admin = await open();
  await signIn(pro, PRO.email, PRO.password);
  await signIn(admin, ADMIN.email, ADMIN.password);
});

test("a household books with a card that declines, and the pro accepts", async () => {
  // Holds are only tried for a pro who can be paid; a run on a fresh database sets her payouts up first.
  await pro.goto("/account");
  const start = pro.locator("#payouts").getByRole("button", { name: /Set up payouts with Stripe|Continue with Stripe/ });
  if (await start.isVisible()) {
    await start.click();
    await pro.getByRole("button", { name: "Finish onboarding" }).click();
    await expect(pro).toHaveURL(/payouts=returned/);
  }

  await household.goto("/sign-up?role=household");
  await household.getByLabel("Your name").fill("Robin Paceley");
  await household.getByLabel("Email").fill(householdEmail);
  await household.getByLabel("Mobile number").fill("07700 900457");
  await household.getByLabel("Postcode").fill("B15 2TT");
  await household.getByLabel("Password").fill("fixture-e2e-2026");
  await household.getByRole("button", { name: "Create account" }).click();
  await expect(household).toHaveURL(/\/find\?welcome=1/);
  await household.locator("label", { has: household.locator('input[name="slots"][value="2am"]') }).click();
  await household.getByRole("button", { name: "See who is free" }).click();
  await expect(household).toHaveURL(/\/find\?service=cleaning$/);

  const proId = row<{ id: string }>("SELECT id FROM users WHERE email = ?", PRO.email).id;
  await household.goto(`/pros/${proId}?service=cleaning`);
  await tile(household, "hold-declined").click();
  await household.getByRole("button", { name: "Book with obligation to pay" }).click();
  await expect(household).toHaveURL(/\/introductions\/[a-z0-9]+\?sent=1/);
  introId = new URL(household.url()).pathname.split("/").pop()!;

  await pro.goto(`/introductions/${introId}`);
  await pro.getByRole("button", { name: "Accept" }).click();
  await expect(pro).toHaveURL(/accepted=1/);
  visitId = row<{ id: string }>("SELECT id FROM visits WHERE introduction_id = ? AND cover_for IS NULL ORDER BY starts_at LIMIT 1", introId).id;
});

test("the first hold is declined, and the round does not try it again the same day", async () => {
  moveVisit(visitId, 48);
  await runPaymentRound(admin);
  expect(hold(visitId)).toMatchObject({ status: "unconfirmed", problem: "declined", hold_attempts: 1 });
  expect(attempts(visitId)).toBe(1);
});

test("saving the same card again, three times, tries nothing", async () => {
  for (let save = 0; save < 3; save++) {
    await household.goto("/account");
    await tile(household, "hold-declined").click();
    await household.getByRole("button", { name: "Use this card instead" }).click();
    await expect(household).toHaveURL(/card=same/);
  }
  await expect(household.getByText("That is the card you already had.")).toBeVisible();
  expect(hold(visitId)).toMatchObject({ status: "unconfirmed", problem: "declined", hold_attempts: 1 });
  expect(attempts(visitId)).toBe(1);
});

test("a different card is tried at once, and holds the visit", async () => {
  await household.goto("/account");
  await tile(household, "visa").click();
  await household.getByRole("button", { name: "Use this card instead" }).click();
  await expect(household).toHaveURL(/card=saved/);
  expect(hold(visitId)).toMatchObject({ status: "confirmed", hold_attempts: 2 });
  expect(attempts(visitId)).toBe(2);
});
