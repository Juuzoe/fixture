import { CONSENT_NO } from "./consent";
import { expect, test, type Page } from "@playwright/test";
import { gbp, moveVisit, row, rows, runPaymentRound, signIn } from "./support";

/**
 * A household changing one visit of a running arrangement, end to end on the offline Stripe test double: skipping it,
 * asking to move it (which the pro answers), and saying nobody came, before and after the visit was charged. Each test
 * checks the page each side sees, the visit's row, the double's own ledger for the hold, and the outbox.
 *
 * Runs with a seeded pro of its own, not the one the other suites book, so nothing they do changes which windows are
 * free here: the first approved cleaner with three windows nobody has asked for and a neighbour free in one of them.
 * Visits are put at a time relative to now in the database, as in payments.spec.ts; everything else goes through the pages.
 */
test.describe.configure({ mode: "serial" });

const ADMIN = { email: "admin@fixture.local", password: "fixture-admin-2026" };
/** Every seeded cleaner but the demo one signs in with this (scripts/seed.ts). */
const SEED_PASSWORD = "fixture-seed-2026";
const HOUSEHOLD = { name: "Robin Testwood", email: `e2e.changes.${Date.now()}@fixture.local`, password: "fixture-e2e-2026" };

type Slot = { day: number; window: "am" | "pm" | "eve" };
type ProRow = { id: string; email: string; name: string; home_district: string; districts: string; availability: string };
type VisitRow = {
  id: string;
  status: string;
  starts_at: string;
  price_pence: number;
  pro_share_pence: number;
  captured_pence: number;
  payment_intent_id: string | null;
  cancelled_by: string | null;
  cancelled_late: number;
  skipped_at: string | null;
  moved_from: string | null;
  moved_window: string | null;
  no_show_reported_at: string | null;
  no_show_note: string;
  no_show_money: string | null;
  no_show_resolved_at: string | null;
};
type Intent = { status: string; amount: number; amount_received: number };

const DAY_NAMES = ["", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const WINDOW_NAMES = { am: "mornings, 8 to 12", pm: "afternoons, 12 to 4", eve: "evenings, 4 to 8" };
const key = (s: Slot) => `${s.day}${s.window}`;

const visit = (id: string) => row<VisitRow>("SELECT * FROM visits WHERE id = ?", id);
const intent = (id: string | null): Intent => JSON.parse(row<{ body: string }>("SELECT body FROM stripe_test_double WHERE id = ?", id ?? "").body);
const emails = (kind: string, ref: string) => rows<{ to_email: string; subject: string; body: string }>("SELECT to_email, subject, body FROM email_outbox WHERE kind = ? AND ref = ?", kind, ref);

/** The pro this run books, and the window it books them in. */
function pickPro(): { pro: ProRow; slot: Slot } {
  const pros = rows<ProRow>(
    `SELECT u.id, u.email, u.name, cp.home_district, cp.districts, cp.availability FROM cleaner_profiles cp JOIN users u ON u.id = cp.user_id
      WHERE cp.status = 'approved' AND cp.away_until IS NULL AND cp.services LIKE '%"id":"cleaning"%'
        AND u.email != 'agnieszka@fixture.local' AND u.email NOT LIKE 'e2e.%' ORDER BY u.name`,
  );
  const free = (p: ProRow) => JSON.parse(p.availability) as Slot[];
  for (const pro of pros) {
    const asked = new Set(rows<Slot>("SELECT day, window FROM introductions WHERE cleaner_id = ? AND status IN ('requested', 'accepted')", pro.id).map(key));
    const open = free(pro).filter((s) => !asked.has(key(s)));
    if (open.length < 3) continue;
    const neighbour = (s: Slot) =>
      pros.some((q) => q.id !== pro.id && (q.home_district === pro.home_district || (JSON.parse(q.districts) as string[]).includes(pro.home_district)) && free(q).some((a) => key(a) === key(s)));
    const slot = open.find(neighbour);
    if (slot) return { pro, slot };
  }
  throw new Error("The seed has no approved cleaner with three windows nobody has asked for and a neighbour free in one of them. Reseed: npm run seed -- --reset");
}

let household: Page;
let pro: Page;
let admin: Page;
let chosen: { pro: ProRow; slot: Slot };
let proFirst = "";
let introId = "";
/** The visit reported while its hold is still on the card; the one skipped; the one moved, then reported after it was charged. */
let held = "";
let skipped = "";
let moved = "";

/** The admin's button for the payment round, pressed as support.ts says, so another spec's round cannot stand in for this one. */
async function runRound() {
  await runPaymentRound(admin);
}

const line = (page: Page, id: string) => page.locator(`[data-visit-id="${id}"]`);

test.beforeAll(async ({ browser }) => {
  chosen = pickPro();
  proFirst = chosen.pro.name.split(" ")[0]!;
  const open = async () => (await browser.newContext({ storageState: { cookies: [CONSENT_NO], origins: [] } })).newPage();
  household = await open();
  pro = await open();
  admin = await open();
  await signIn(pro, chosen.pro.email, SEED_PASSWORD);
  await signIn(admin, ADMIN.email, ADMIN.password);
});

test("a household books a weekly slot with a pro who can be paid, and its visits are planned", async () => {
  await pro.goto("/account");
  const panel = pro.locator("#payouts");
  await expect(panel).toBeVisible();
  const start = panel.getByRole("button", { name: /Set up payouts with Stripe|Continue with Stripe/ });
  if (await start.isVisible()) {
    await start.click();
    await expect(pro).toHaveURL(/\/account\/payouts\/test-onboarding\?account=acct_/);
    await pro.getByRole("button", { name: "Finish onboarding" }).click();
    await expect(pro).toHaveURL(/payouts=returned/);
  }
  await expect(panel.getByText("Payouts on")).toBeVisible();

  await household.goto("/sign-up?role=household");
  await household.getByLabel("Your name").fill(HOUSEHOLD.name);
  await household.getByLabel("Email").fill(HOUSEHOLD.email);
  await household.getByLabel("Mobile number").fill("07700 900789");
  await household.getByLabel("Postcode").fill(`${chosen.pro.home_district} 2TT`);
  await household.getByLabel("Password").fill(HOUSEHOLD.password);
  await household.getByRole("button", { name: "Create account" }).click();
  await expect(household).toHaveURL(/\/find\?welcome=1/);
  await household.locator("label", { has: household.locator(`input[name="slots"][value="${key(chosen.slot)}"]`) }).click();
  await household.getByRole("button", { name: "See who is free" }).click();
  await expect(household).toHaveURL(/\/find\?service=cleaning$/);

  await household.goto(`/pros/${chosen.pro.id}?service=cleaning&frequency=weekly`);
  await expect(household.getByRole("radio", { name: new RegExp(`${DAY_NAMES[chosen.slot.day]} ${WINDOW_NAMES[chosen.slot.window]}`) })).toBeChecked();
  await household.getByRole("button", { name: "Book with obligation to pay" }).click();
  await expect(household).toHaveURL(/\/introductions\/[a-z0-9]+\?sent=1/);
  introId = new URL(household.url()).pathname.split("/").pop()!;

  await pro.goto(`/introductions/${introId}`);
  await pro.getByRole("button", { name: "Accept" }).click();
  await expect(pro).toHaveURL(/accepted=1/);
  const planned = rows<{ id: string }>("SELECT id FROM visits WHERE introduction_id = ? AND cover_for IS NULL ORDER BY starts_at", introId).map((v) => v.id);
  expect(planned.length).toBeGreaterThanOrEqual(3);
  [held, skipped] = planned as [string, string];
  // The last one planned is two weeks or more away: its whole week is still open to move into.
  moved = planned.at(-1)!;
});

test("a move can be taken back, and one the pro does not answer in time lapses: either way the visit stays where it was", async () => {
  const before = visit(skipped);
  await household.goto(`/introductions/${introId}`);
  await line(household, skipped).getByRole("button", { name: /^Move,/ }).click();
  await household.getByRole("dialog").getByRole("button", { name: `Ask ${proFirst} to move it` }).click();
  await expect(household).toHaveURL(new RegExp(`moveAsked=${skipped}`));
  await line(household, skipped).getByRole("button", { name: "Take back the request" }).click();
  await household.getByRole("dialog").getByRole("button", { name: "Take it back" }).click();
  await expect(household).toHaveURL(new RegExp(`moveWithdrawn=${skipped}`));
  const withdrawn = row<{ id: string; status: string }>("SELECT id, status FROM visit_moves WHERE visit_id = ? ORDER BY created_at DESC LIMIT 1", skipped);
  expect(withdrawn.status).toBe("withdrawn");
  expect(emails("move-withdrawn", withdrawn.id)[0]?.to_email).toBe(chosen.pro.email);
  await expect(line(household, skipped)).not.toContainText("Move asked");

  // Asked again, and then the visit is six hours away with no answer: past the half day the pro has.
  await line(household, skipped).getByRole("button", { name: /^Move,/ }).click();
  await household.getByRole("dialog").getByRole("button", { name: `Ask ${proFirst} to move it` }).click();
  await expect(household).toHaveURL(new RegExp(`moveAsked=${skipped}`));
  const asked = row<{ id: string }>("SELECT id FROM visit_moves WHERE visit_id = ? AND status = 'requested'", skipped);
  moveVisit(skipped, 6);
  const moment = visit(skipped).starts_at;
  // Before the round has caught up, the pro is no longer offered the answer.
  await pro.goto(`/introductions/${introId}`);
  await expect(line(pro, skipped).getByRole("button", { name: /Accept the move/ })).toHaveCount(0);
  await runRound();
  expect(row<{ status: string }>("SELECT status FROM visit_moves WHERE id = ?", asked.id).status).toBe("lapsed");
  expect(visit(skipped)).toMatchObject({ starts_at: moment, moved_from: null });
  expect(before.moved_from).toBeNull();
  const [mail] = emails("move-answered", asked.id);
  expect(mail?.to_email).toBe(HOUSEHOLD.email);
  expect(mail?.body).toContain("did not answer in time, so your visit stays where it was");
});

test("with a day or more to go the household skips one visit: the hold is released, nothing is charged, the rest carry on", async () => {
  moveVisit(skipped, 48);
  await runRound();
  const before = visit(skipped);
  expect(before.status).toBe("confirmed");

  await household.goto(`/introductions/${introId}`);
  await line(household, skipped).getByRole("button", { name: "Skip this visit" }).click();
  const dialog = household.getByRole("dialog");
  await expect(dialog).toContainText(`the ${gbp(before.price_pence)} hold on your card is released and nothing is charged`);
  await expect(dialog).toContainText("Only this visit is off");
  await dialog.getByRole("button", { name: "Skip this visit" }).click();
  await expect(household).toHaveURL(new RegExp(`skipped=${skipped}`));
  await expect(household.getByRole("status").filter({ hasText: "Skipped:" })).toContainText("Nothing was charged, and the visits after it carry on.");
  await expect(line(household, skipped)).toContainText("Skipped");

  const v = visit(skipped);
  expect(v).toMatchObject({ status: "cancelled", cancelled_by: "household", cancelled_late: 0, captured_pence: 0 });
  expect(v.skipped_at).toBeTruthy();
  expect(intent(v.payment_intent_id)).toMatchObject({ status: "canceled", amount_received: 0 });
  // The arrangement and the visits after it are untouched.
  expect(row<{ status: string }>("SELECT status FROM introductions WHERE id = ?", introId).status).toBe("accepted");
  expect(visit(moved).status).toBe("scheduled");

  // The pro sees it where they look for their week, with what it means for their pay, and has it by email.
  await pro.goto("/home");
  await expect(line(pro, skipped)).toContainText("Skipped");
  await expect(line(pro, skipped)).toContainText("skipped this visit in good time, so do not go. Nothing is paid for it");
  await pro.goto(`/introductions/${introId}`);
  await expect(line(pro, skipped)).toContainText("Nothing is paid for it; your other visits are unchanged.");
  const [mail] = emails("visit-skipped", skipped);
  expect(mail?.to_email).toBe(chosen.pro.email);
  expect(mail?.body).toContain("Do not go; nothing is paid for it.");
});

test("under 24 hours there is no skip or move: the button is the late cancellation, with its price on it", async () => {
  moveVisit(held, 12);
  await runRound();
  const v = visit(held);
  expect(v.status).toBe("confirmed");
  const half = gbp(Math.round(v.price_pence / 2));

  await household.goto(`/introductions/${introId}`);
  const row = line(household, held);
  await expect(row.getByRole("button", { name: `Cancel visit and pay ${half}` })).toBeVisible();
  await expect(row.getByRole("button", { name: "Skip this visit" })).toHaveCount(0);
  await expect(row.getByRole("button", { name: /^Move,/ })).toHaveCount(0);
  // Nothing was pressed: the hold is still there in full.
  expect(intent(v.payment_intent_id)).toMatchObject({ status: "requires_capture", amount_received: 0 });
});

test("a move is a request: the pro is emailed, sees their pay is the same, and declining leaves the visit where it was", async () => {
  const before = visit(moved);
  await household.goto(`/introductions/${introId}`);
  await line(household, moved).getByRole("button", { name: /^Move,/ }).click();
  const dialog = household.getByRole("dialog");
  await expect(dialog).toContainText(`until they say yes the visit stays where it is`);
  const first = dialog.getByRole("radio").first();
  await expect(first).toBeChecked();
  const to = (await first.getAttribute("value"))!;
  expect(to).not.toBe(before.starts_at);
  await dialog.getByLabel(/A line to/).fill("Dentist that morning.\nAfter two is best.");
  await dialog.getByRole("button", { name: `Ask ${proFirst} to move it` }).click();
  await expect(household).toHaveURL(new RegExp(`moveAsked=${moved}`));
  await expect(line(household, moved)).toContainText("Move asked");
  await expect(line(household, moved)).toContainText(`You asked ${proFirst} to move this to`);

  // Asked, not moved.
  const asked = row<{ id: string; status: string; to_starts_at: string }>("SELECT id, status, to_starts_at FROM visit_moves WHERE visit_id = ? ORDER BY created_at DESC LIMIT 1", moved);
  expect(asked).toMatchObject({ status: "requested", to_starts_at: to });
  expect(visit(moved).starts_at).toBe(before.starts_at);
  const [mail] = emails("move-asked", asked.id);
  expect(mail?.to_email).toBe(chosen.pro.email);
  expect(mail?.body).toContain(`You are paid the same for it, ${gbp(before.pro_share_pence)}.`);
  // What the household typed is on one line of the email.
  expect(mail?.body).toContain('Their note: "Dentist that morning. After two is best."');

  await pro.goto("/home");
  await expect(pro.getByRole("status").filter({ hasText: "A household asks to move a visit." })).toContainText(`Your pay stays ${gbp(before.pro_share_pence)}`);
  await pro.goto(`/introductions/${introId}`);
  await expect(line(pro, moved)).toContainText("Move asked");
  await line(pro, moved).getByRole("button", { name: /Decline the move/ }).click();
  await expect(pro).toHaveURL(new RegExp(`moveDeclined=${moved}`));

  expect(row<{ status: string }>("SELECT status FROM visit_moves WHERE id = ?", asked.id).status).toBe("declined");
  expect(visit(moved)).toMatchObject({ starts_at: before.starts_at, moved_from: null, status: before.status });
  await household.goto(`/introductions/${introId}`);
  await expect(line(household, moved)).not.toContainText("Move asked");
  const [answer] = emails("move-answered", asked.id);
  expect(answer?.to_email).toBe(HOUSEHOLD.email);
  expect(answer?.subject).toMatch(/^Not moved: your visit stays /);
});

test("when the pro accepts, the visit moves to the new window at the same price and both sides see it", async () => {
  const before = visit(moved);
  await household.goto(`/introductions/${introId}`);
  await line(household, moved).getByRole("button", { name: /^Move,/ }).click();
  const dialog = household.getByRole("dialog");
  const to = (await dialog.getByRole("radio").first().getAttribute("value"))!;
  await dialog.getByRole("button", { name: `Ask ${proFirst} to move it` }).click();
  await expect(household).toHaveURL(new RegExp(`moveAsked=${moved}`));

  await pro.goto(`/introductions/${introId}`);
  await line(pro, moved).getByRole("button", { name: /Accept the move/ }).click();
  await expect(pro).toHaveURL(new RegExp(`moved=${moved}`));
  await expect(line(pro, moved)).toContainText("Moved");
  await expect(line(pro, moved)).toContainText(`Your pay is the same, ${gbp(before.pro_share_pence)}.`);

  const v = visit(moved);
  expect(v).toMatchObject({ starts_at: to, moved_from: before.starts_at, status: before.status, price_pence: before.price_pence, pro_share_pence: before.pro_share_pence });
  expect(v.moved_window).toMatch(/^(am|pm|eve)$/);
  // Same week, Monday to Sunday.
  const monday = (iso: string) => {
    const d = new Date(iso);
    return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - ((d.getUTCDay() + 6) % 7))).toISOString().slice(0, 10);
  };
  expect(monday(v.starts_at)).toBe(monday(before.starts_at));

  await household.goto(`/introductions/${introId}`);
  await expect(line(household, moved)).toContainText("Moved");
  await expect(line(household, moved)).toContainText(`as ${proFirst} agreed. The price is the same.`);
  const accepted = row<{ id: string }>("SELECT id FROM visit_moves WHERE visit_id = ? AND status = 'accepted'", moved);
  expect(emails("move-answered", accepted.id)[0]?.subject).toMatch(new RegExp(`^Moved: ${proFirst} comes `));
  // The rhythm is still planned from the date the visit was first on: the next round plans no second visit into that week.
  await runRound();
  const weekStart = `${monday(before.starts_at)}T00:00:00.000Z`;
  const weekEnd = new Date(Date.parse(weekStart) + 7 * 86_400_000).toISOString();
  expect(rows("SELECT id FROM visits WHERE introduction_id = ? AND cover_for IS NULL AND id != ? AND starts_at >= ? AND starts_at < ?", introId, moved, weekStart, weekEnd)).toEqual([]);
});

test("nobody came: the hold is released, never captured; the pro and the admin are told; the household sees who else is free", async () => {
  // Its window opened an hour ago and the hold is still on the card.
  moveVisit(held, -1);
  const before = visit(held);
  expect(before.status).toBe("confirmed");

  await household.goto(`/introductions/${introId}`);
  await line(household, held).getByRole("button", { name: "Nobody came" }).click();
  const dialog = household.getByRole("dialog");
  await expect(dialog).toContainText(`The ${gbp(before.price_pence)} hold on your card is released and nothing is charged.`);
  await dialog.getByLabel(/What happened/).fill("Waited until eleven.\nNo call.");
  await dialog.getByRole("button", { name: "Report that nobody came" }).click();
  await expect(household).toHaveURL(new RegExp(`reported=${held}`));
  await expect(household.getByRole("status").filter({ hasText: "Reported: nobody came" })).toContainText("The hold was released and nothing was charged.");
  await expect(line(household, held)).toContainText("No-show reported");

  const v = visit(held);
  expect(v).toMatchObject({ status: "cancelled", cancelled_by: "pro", captured_pence: 0, no_show_money: "released", no_show_resolved_at: null });
  expect(v.no_show_reported_at).toBeTruthy();
  expect(intent(v.payment_intent_id)).toMatchObject({ status: "canceled", amount_received: 0 });
  // A payment round after the report still takes nothing.
  await runRound();
  expect(visit(held).captured_pence).toBe(0);
  expect(intent(v.payment_intent_id).amount_received).toBe(0);

  // The next vetted pros free in that slot, each with the way to ask them for it.
  await household.goto(`/introductions/${introId}`);
  await expect(household.getByRole("heading", { name: `Who else is free ${DAY_NAMES[chosen.slot.day]} ${WINDOW_NAMES[chosen.slot.window]}` })).toBeVisible();
  const ask = household.getByRole("link", { name: "See profile and ask" }).first();
  const href = (await ask.getAttribute("href"))!;
  expect(href).toContain(`slots=${key(chosen.slot)}`);
  expect(href).not.toContain(chosen.pro.id);
  await ask.click();
  await expect(household).toHaveURL(/\/pros\/[a-z0-9]+\?service=cleaning/);
  await expect(household.getByRole("radio", { name: new RegExp(`${DAY_NAMES[chosen.slot.day]} ${WINDOW_NAMES[chosen.slot.window]}`) })).toBeChecked();
  await expect(household.getByRole("button", { name: "Book with obligation to pay" })).toBeVisible();

  const toPro = emails("no-show-reported", `${held}:pro`)[0];
  expect(toPro?.to_email).toBe(chosen.pro.email);
  expect(toPro?.body).toContain("nothing is paid for this visit");
  expect(toPro?.body).toContain('They wrote: "Waited until eleven. No call."');
  const toAdmin = emails("no-show-reported", `${held}:admin`)[0];
  expect(toAdmin?.subject).toContain(`No-show reported: ${HOUSEHOLD.name}`);
  expect(toAdmin?.body).toContain(`/admin/visits/${held}`);

  await pro.goto("/home");
  await expect(pro.getByRole("heading", { name: "Reported as missed" })).toBeVisible();
  await expect(line(pro, held)).toContainText("reported that nobody came. The hold was released, so nothing is paid for this visit.");

  // On the admin board with the visits needing cover, and on the visit's page, until the admin clears it.
  await admin.goto("/admin/board");
  await expect(admin.getByRole("heading", { name: "Visits that need you" })).toBeVisible();
  const boardRow = admin.getByRole("row").filter({ has: admin.locator(`a[href="/admin/visits/${held}"]`) });
  await expect(boardRow).toContainText("No-show reported");
  await expect(boardRow).toContainText("Hold released; nothing charged");
  await boardRow.getByRole("link", { name: "Deal with it" }).click();
  await expect(admin.getByRole("heading", { name: "Reported as missed" })).toBeVisible();
  await expect(admin.getByText("Waited until eleven.")).toBeVisible();
  await expect(admin.getByText("The hold was released. Nothing was charged.")).toBeVisible();
  await admin.getByRole("button", { name: "Mark as dealt with" }).click();
  await admin.getByRole("dialog").getByRole("button", { name: "Take it off the board" }).click();
  await expect(admin).toHaveURL(/cleared=1/);
  expect(visit(held).no_show_resolved_at).toBeTruthy();
  await admin.goto("/admin/board");
  await expect(admin.locator(`a[href="/admin/visits/${held}"]`)).toHaveCount(0);
});

test("a no-show reported after the visit was charged refunds nothing: it is flagged for the admin to refund in Stripe", async () => {
  moveVisit(moved, 48);
  await runRound();
  expect(visit(moved).status).toBe("confirmed");
  // Its window closed an hour ago, and the round has taken the payment.
  moveVisit(moved, -5);
  await runRound();
  const paid = visit(moved);
  expect(paid).toMatchObject({ status: "completed", captured_pence: paid.price_pence });

  await household.goto(`/introductions/${introId}`);
  await line(household, moved).getByRole("button", { name: "Nobody came" }).click();
  const dialog = household.getByRole("dialog");
  await expect(dialog).toContainText("Reporting it does not refund it by itself");
  await dialog.getByRole("button", { name: "Report that nobody came" }).click();
  await expect(household).toHaveURL(new RegExp(`reported=${moved}`));
  await expect(line(household, moved)).toContainText(`This visit had already been charged, ${gbp(paid.price_pence)}`);

  // Still paid, in the database and at the provider: no refund was made in code.
  const v = visit(moved);
  expect(v).toMatchObject({ status: "completed", captured_pence: paid.price_pence, no_show_money: "captured" });
  expect(intent(v.payment_intent_id)).toMatchObject({ status: "succeeded", amount_received: paid.price_pence });

  await admin.goto("/admin/board");
  const boardRow = admin.getByRole("row").filter({ has: admin.locator(`a[href="/admin/visits/${moved}"]`) });
  await expect(boardRow).toContainText("Already charged: refund it in Stripe");
  await admin.goto(`/admin/visits/${moved}`);
  await expect(admin.getByText(`Already charged: ${gbp(paid.price_pence)}.`)).toBeVisible();
  await expect(admin.getByRole("status").filter({ hasText: "Already charged" })).toContainText(`refund the payment in the Stripe dashboard: ${v.payment_intent_id}`);
  expect(emails("no-show-reported", `${moved}:admin`)[0]?.body).toContain("Nothing was refunded; a refund is made in the Stripe dashboard.");
  await pro.goto("/home");
  await expect(line(pro, moved)).toContainText("after this visit was paid");
});

test("a visit can no longer be reported a day after its window closed", async () => {
  // The skipped one is closed already; the report button is offered on neither it nor a visit long over.
  await household.goto(`/introductions/${introId}`);
  await expect(line(household, skipped).getByRole("button", { name: "Nobody came" })).toHaveCount(0);
  const later = rows<{ id: string }>("SELECT id FROM visits WHERE introduction_id = ? AND status = 'scheduled' ORDER BY starts_at", introId)[0];
  test.skip(!later, "Every planned visit was used by the tests above");
  // Held, then its window closed 25 hours ago without the round running in between: still confirmed, but too late to report.
  moveVisit(later!.id, 48);
  await runRound();
  moveVisit(later!.id, -29);
  await household.goto(`/introductions/${introId}`);
  await expect(line(household, later!.id)).toBeVisible();
  await expect(line(household, later!.id).getByRole("button", { name: "Nobody came" })).toHaveCount(0);
});

test("the household ends the arrangement, which frees the pro's window for the next run", async () => {
  await household.goto(`/introductions/${introId}`);
  await household.getByRole("button", { name: "End this introduction" }).click();
  await household.getByRole("dialog").getByRole("button", { name: "End introduction" }).click();
  await expect(household).toHaveURL(/ended=1/);
  expect(row<{ status: string }>("SELECT status FROM introductions WHERE id = ?", introId).status).toBe("ended");
});
