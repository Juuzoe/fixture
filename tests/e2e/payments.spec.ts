import Stripe from "stripe";
import { CONSENT_NO } from "./consent";
import { expect, test, type Page } from "@playwright/test";
import { gbp, moveVisit, row, rows, signIn } from "./support";
import { E2E_WEBHOOK_SECRET } from "./webhook-secret";

/**
 * Card payments, end to end, on the offline Stripe test double (playwright.config.ts blanks the Stripe keys):
 * the pro sets up payouts, a household books and saves the 4242 test card, the pro accepts, and the payment round
 * holds, captures and releases. Visits are moved in time in the database so the round has something due; everything
 * else goes through the pages. Each test checks the page and the double's own ledger.
 * Needs the seed: agnieszka@fixture.local, approved, in B15, free Tuesday mornings; and the admin.
 */
test.describe.configure({ mode: "serial" });

const PRO = { email: "agnieszka@fixture.local", password: "fixture-cleaner-2026" };
const ADMIN = { email: "admin@fixture.local", password: "fixture-admin-2026" };

type VisitRow = {
  id: string;
  status: string;
  price_pence: number;
  pro_share_pence: number;
  fee_pence: number;
  captured_pence: number;
  fee_captured_pence: number;
  payment_intent_id: string | null;
  cancelled_by: string | null;
  cancelled_late: number;
};
type Intent = { status: string; amount: number; amount_received: number; application_fee_amount: number; destination: string; customer: string };

const visit = (id: string) => row<VisitRow>("SELECT * FROM visits WHERE id = ?", id);
const intent = (id: string | null): Intent => JSON.parse(row<{ body: string }>("SELECT body FROM stripe_test_double WHERE id = ?", id ?? "").body);

let household: Page;
let pro: Page;
let admin: Page;
const householdEmail = `e2e.pays.${Date.now()}@fixture.local`;
let introId = "";
let visitIds: string[] = [];
/** Every request the three browsers make that is not to the app itself: the flows must need no network. */
const offsite: string[] = [];

/** The admin's button for the payment round, which otherwise runs by itself every ten minutes. */
async function runRound() {
  await admin.goto("/admin/board");
  await admin.getByRole("button", { name: "Run the payment round now" }).click();
  await expect(admin).toHaveURL(/round=1/);
  await expect(admin.getByText("Payment round done.")).toBeVisible();
}

test.beforeAll(async ({ browser, baseURL }) => {
  const app = new URL(baseURL!).origin;
  const open = async () => {
    const context = await browser.newContext({ storageState: { cookies: [CONSENT_NO], origins: [] } });
    context.on("request", (r) => {
      if (!r.url().startsWith(app) && !r.url().startsWith("data:")) offsite.push(r.url());
    });
    return context.newPage();
  };
  household = await open();
  pro = await open();
  admin = await open();
  await signIn(pro, PRO.email, PRO.password);
  await signIn(admin, ADMIN.email, ADMIN.password);
});

test("the pro sets up payouts through Stripe's onboarding", async () => {
  await pro.goto("/account");
  const panel = pro.locator("#payouts");
  await expect(panel).toBeVisible();
  // A second run finds her set up already; the first goes through the double's stand-in for Stripe's form.
  const start = panel.getByRole("button", { name: /Set up payouts with Stripe|Continue with Stripe/ });
  if (await start.isVisible()) {
    await start.click();
    await expect(pro).toHaveURL(/\/account\/payouts\/test-onboarding\?account=acct_/);
    await pro.getByRole("button", { name: "Finish onboarding" }).click();
    await expect(pro).toHaveURL(/payouts=returned/);
    await expect(pro.getByText("Payouts are on.")).toBeVisible();
  }
  await expect(panel.getByText("Payouts on")).toBeVisible();
  expect(row<{ payouts_status: string }>("SELECT payouts_status FROM cleaner_profiles cp JOIN users u ON u.id = cp.user_id WHERE u.email = ?", PRO.email).payouts_status).toBe("enabled");
});

test("a household books, saving and authenticating its card with the request", async () => {
  await household.goto("/sign-up?role=household");
  await household.getByLabel("Your name").fill("Pat Testwood");
  await household.getByLabel("Email").fill(householdEmail);
  await household.getByLabel("Mobile number").fill("07700 900456");
  await household.getByLabel("Postcode").fill("B15 2TT");
  await household.getByLabel("Password").fill("fixture-e2e-2026");
  await household.getByRole("button", { name: "Create account" }).click();
  await expect(household).toHaveURL(/\/find\?welcome=1/);
  await household.locator("label", { has: household.locator('input[name="slots"][value="2am"]') }).click();
  await household.getByRole("button", { name: "See who is free" }).click();
  await expect(household).toHaveURL(/\/find\?service=cleaning$/);

  const proId = row<{ id: string }>("SELECT id FROM users WHERE email = ?", PRO.email).id;
  await household.goto(`/pros/${proId}?service=cleaning`);
  await expect(household.getByRole("radio", { name: /Tuesday mornings, 8 to 12/ })).toBeChecked();
  // No card yet, so the request carries one: Stripe's test cards, 4242 picked first.
  await expect(household.getByRole("radio", { name: /4242 4242 4242 4242/ })).toBeChecked();
  await household.getByRole("button", { name: "Book with obligation to pay" }).click();
  await expect(household).toHaveURL(/\/introductions\/[a-z0-9]+\?sent=1/);
  introId = new URL(household.url()).pathname.split("/").pop()!;

  const saved = row<{ card_brand: string; card_last4: string; stripe_customer_id: string }>(
    "SELECT card_brand, card_last4, stripe_customer_id FROM household_profiles hp JOIN users u ON u.id = hp.user_id WHERE u.email = ?",
    householdEmail,
  );
  expect(saved).toMatchObject({ card_brand: "visa", card_last4: "4242" });
  expect(saved.stripe_customer_id).toMatch(/^cus_/);
  await household.goto("/account");
  await expect(household.getByText("Visa ending 4242")).toBeVisible();
});

test("the pro accepts, and the arrangement's visits are planned week by week at the locked price", async () => {
  await pro.goto(`/introductions/${introId}`);
  await pro.getByRole("button", { name: "Accept" }).click();
  await expect(pro).toHaveURL(/accepted=1/);
  await expect(pro.getByRole("heading", { name: "Visits" })).toBeVisible();

  const planned = rows<{ id: string; starts_at: string }>("SELECT id, starts_at FROM visits WHERE introduction_id = ? AND cover_for IS NULL ORDER BY starts_at", introId);
  expect(planned.length).toBeGreaterThanOrEqual(3);
  const gaps = planned.slice(1).map((v, i) => Math.round((Date.parse(v.starts_at) - Date.parse(planned[i]!.starts_at)) / 86_400_000));
  expect(new Set(gaps)).toEqual(new Set([7]));
  const intro = row<{ hours: number; rate_pence: number; fee_visit_pence: number }>("SELECT hours, rate_pence, fee_visit_pence FROM introductions WHERE id = ?", introId);
  for (const { id } of planned) {
    const v = visit(id);
    expect(v.pro_share_pence).toBe(Math.round(intro.rate_pence * intro.hours));
    expect(v.fee_pence).toBe(intro.fee_visit_pence);
    expect(v.price_pence).toBe(v.pro_share_pence + v.fee_pence);
  }
  visitIds = planned.map((v) => v.id);
});

test("inside six days of a visit its price is held on the card, and only then is the visit confirmed", async () => {
  const first = visitIds[0]!;
  moveVisit(first, 48);
  await runRound();
  const v = visit(first);
  expect(v.status).toBe("confirmed");
  const pi = intent(v.payment_intent_id);
  expect(pi).toMatchObject({ status: "requires_capture", amount: v.price_pence, application_fee_amount: v.fee_pence });
  expect(pi.destination).toMatch(/^acct_/);

  await household.goto(`/introductions/${introId}`);
  const line = household.locator(`[data-visit-id="${first}"]`);
  await expect(line).toContainText("Confirmed");
  await expect(line).toContainText(`${gbp(v.price_pence)} held on your card`);
});

test("after the visit the hold is captured: the pro's share goes to them and Fixture keeps its fee", async () => {
  const first = visitIds[0]!;
  moveVisit(first, -5);
  await runRound();
  const v = visit(first);
  expect(v).toMatchObject({ status: "completed", captured_pence: v.price_pence, fee_captured_pence: v.fee_pence });
  expect(intent(v.payment_intent_id)).toMatchObject({ status: "succeeded", amount_received: v.price_pence, application_fee_amount: v.fee_pence });

  await household.goto(`/introductions/${introId}`);
  await expect(household.locator(`[data-visit-id="${first}"]`)).toContainText(`Paid ${gbp(v.price_pence)}`);
  await pro.goto(`/introductions/${introId}`);
  await expect(pro.locator(`[data-visit-id="${first}"]`)).toContainText(`Paid: ${gbp(v.pro_share_pence)} to you.`);
});

test("a household cancelling under 24 hours before pays half the hold, all of it to the pro and none to Fixture", async () => {
  const second = visitIds[1]!;
  moveVisit(second, 12);
  await runRound();
  const held = visit(second);
  expect(held.status).toBe("confirmed");
  const half = Math.round(held.price_pence / 2);

  await household.goto(`/introductions/${introId}`);
  await household.locator(`[data-visit-id="${second}"]`).getByRole("button", { name: "Cancel visit" }).click();
  const dialog = household.getByRole("dialog");
  await expect(dialog).toContainText(`half the price, ${gbp(half)}, is charged`);
  await dialog.getByRole("button", { name: `Cancel and pay ${gbp(half)}` }).click();
  await expect(household).toHaveURL(new RegExp(`cancelled=${second}`));
  await expect(household.getByRole("status").filter({ hasText: "Visit cancelled" })).toContainText(`${gbp(half)} charged, all of it to Agnieszka`);

  const v = visit(second);
  expect(v).toMatchObject({ status: "cancelled", cancelled_by: "household", cancelled_late: 1, captured_pence: half, fee_captured_pence: 0 });
  expect(intent(v.payment_intent_id)).toMatchObject({ status: "succeeded", amount_received: half, application_fee_amount: 0 });
});

test("a pro cancelling releases the hold: the household pays nothing and Fixture looks for cover", async () => {
  const third = visitIds[2]!;
  moveVisit(third, 72);
  await runRound();
  expect(visit(third).status).toBe("confirmed");

  await pro.goto(`/introductions/${introId}`);
  await pro.locator(`[data-visit-id="${third}"]`).getByRole("button", { name: "Cancel visit" }).click();
  const dialog = pro.getByRole("dialog");
  await expect(dialog).toContainText("Pat is not charged");
  await dialog.getByRole("button", { name: "Cancel visit" }).click();
  await expect(pro).toHaveURL(new RegExp(`cancelled=${third}`));

  const v = visit(third);
  expect(v).toMatchObject({ status: "cancelled", cancelled_by: "pro", captured_pence: 0, fee_captured_pence: 0 });
  expect(intent(v.payment_intent_id)).toMatchObject({ status: "canceled", amount_received: 0 });

  await household.goto(`/introductions/${introId}`);
  await expect(household.locator(`[data-visit-id="${third}"]`)).toContainText("Agnieszka cancelled. Nothing was charged, and Fixture is finding cover.");
  await admin.goto(`/admin/visits/${third}`);
  await expect(admin.getByRole("heading", { name: "Who could cover" })).toBeVisible();
});

test("the webhook takes only events signed with the endpoint's secret, and each one once", async ({ request }) => {
  const done = visit(visitIds[0]!);
  const payload = JSON.stringify({
    id: `evt_e2e_${Date.now()}`,
    object: "event",
    type: "payment_intent.succeeded",
    created: Math.floor(Date.now() / 1000),
    data: { object: { id: done.payment_intent_id, object: "payment_intent" } },
  });
  const post = (signature: string) => request.post("/api/stripe/webhook", { data: payload, headers: { "content-type": "application/json", "stripe-signature": signature } });

  expect((await post("t=1,v1=forged")).status()).toBe(400);
  const signature = Stripe.webhooks.generateTestHeaderString({ payload, secret: E2E_WEBHOOK_SECRET });
  const first = await post(signature);
  expect(first.status()).toBe(200);
  expect(await first.json()).toEqual({ received: true, outcome: "handled" });
  expect(await (await post(signature)).json()).toEqual({ received: true, outcome: "duplicate" });
  // The event re-read the hold from the provider: the visit stays exactly as captured.
  expect(visit(done.id)).toMatchObject({ status: "completed", captured_pence: done.captured_pence });
});

test("nothing in these flows reached past the app: no Stripe.js, no Stripe API, no network", () => {
  expect(offsite).toEqual([]);
});
