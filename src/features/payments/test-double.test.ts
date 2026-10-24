import { after, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { db } from "../../server/db/connection.ts";
import { testDouble } from "./test-double.ts";

// The double keeps its ledger in the app's SQLite file; these tests get a database of their own.
const dir = mkdtempSync(join(tmpdir(), "fixture-double-"));
process.env.DATABASE_PATH = join(dir, "test.db");
after(() => {
  // Windows will not delete a database file that is still open.
  db().close();
  delete (globalThis as { __fixtureDb?: unknown }).__fixtureDb;
  rmSync(dir, { recursive: true, force: true });
});

const double = testDouble();

async function household(card: string) {
  const customerId = await double.createCustomer({ email: "h@fixture.local", name: "H", householdId: "h1" });
  const si = await double.createSetupIntent(customerId);
  await double.confirmSetupWithTestCard(si.id, card);
  return { customerId, setup: await double.completeSetup(si.id, customerId) };
}

async function pro(enabled = true) {
  const accountId = await double.createPayoutAccount({ email: "p@fixture.local", proId: "p1" });
  if (enabled) await double.finishOnboarding(accountId);
  return accountId;
}

const hold = (customerId: string, paymentMethodId: string, destinationAccountId: string, key: string) =>
  double.placeHold({ amountPence: 4569, feePence: 944, customerId, paymentMethodId, destinationAccountId, description: "Test visit", metadata: {}, idempotencyKey: key });

test("the 4242 card saves, holds, and is captured in full with Fixture's fee", async () => {
  const { customerId, setup } = await household("visa");
  assert.ok(setup.ok);
  assert.deepEqual({ brand: setup.card.brand, last4: setup.card.last4 }, { brand: "visa", last4: "4242" });
  const state = await hold(customerId, setup.card.paymentMethodId, await pro(), "k1");
  assert.equal(state.status, "held");
  if (state.status !== "held") return;
  assert.deepEqual(await double.capture({ paymentIntentId: state.paymentIntentId, amountPence: 4569, feePence: 944, idempotencyKey: "c1" }), { capturedPence: 4569, feePence: 944 });
  const pi = double.intent(state.paymentIntentId);
  assert.equal(pi.status, "succeeded");
  assert.equal(pi.amount_received, 4569);
  assert.equal(pi.application_fee_amount, 944);
});

test("a hold can be partly captured with no fee, and never beyond what was held", async () => {
  const { customerId, setup } = await household("visa");
  assert.ok(setup.ok);
  const destination = await pro();
  const a = await hold(customerId, setup.card.paymentMethodId, destination, "k2");
  assert.equal(a.status, "held");
  await assert.rejects(double.capture({ paymentIntentId: a.paymentIntentId!, amountPence: 5000, feePence: 0, idempotencyKey: "c2" }), /from a hold of 4569/);
  assert.deepEqual(await double.capture({ paymentIntentId: a.paymentIntentId!, amountPence: 2285, feePence: 0, idempotencyKey: "c3" }), { capturedPence: 2285, feePence: 0 });
  assert.equal(double.intent(a.paymentIntentId!).application_fee_amount, 0);
});

test("a released hold cannot be captured, and releasing twice is harmless", async () => {
  const { customerId, setup } = await household("visa");
  assert.ok(setup.ok);
  const h = await hold(customerId, setup.card.paymentMethodId, await pro(), "k3");
  await double.release(h.paymentIntentId!, "r1");
  await double.release(h.paymentIntentId!, "r2");
  assert.deepEqual(await double.readHold(h.paymentIntentId!), { status: "released", paymentIntentId: h.paymentIntentId, expired: false });
  await assert.rejects(double.capture({ paymentIntentId: h.paymentIntentId!, amountPence: 100, feePence: 0, idempotencyKey: "c4" }), /only a hold can be captured/);
});

test("the same idempotency key gives back the same hold", async () => {
  const { customerId, setup } = await household("visa");
  assert.ok(setup.ok);
  const destination = await pro();
  const first = await hold(customerId, setup.card.paymentMethodId, destination, "same");
  const again = await hold(customerId, setup.card.paymentMethodId, destination, "same");
  assert.equal(again.paymentIntentId, first.paymentIntentId);
});

test("each test card behaves as Stripe documents it", async () => {
  const declinedAtSetup = await household("declined");
  assert.deepEqual(declinedAtSetup.setup, { ok: false, message: "Your card was declined." });

  const destination = await pro();
  const failing = await household("hold-declined");
  assert.ok(failing.setup.ok);
  assert.equal((await hold(failing.customerId, failing.setup.card.paymentMethodId, destination, "k4")).status, "declined");

  const strict = await household("always-authenticate");
  assert.ok(strict.setup.ok);
  const stopped = await hold(strict.customerId, strict.setup.card.paymentMethodId, destination, "k5");
  assert.equal(stopped.status, "needs_authentication");
  await double.authenticateHold(stopped.paymentIntentId!);
  assert.equal((await double.readHold(stopped.paymentIntentId!)).status, "held");
});

test("a hold to a pro who has not finished onboarding is refused", async () => {
  const { customerId, setup } = await household("visa");
  assert.ok(setup.ok);
  await assert.rejects(hold(customerId, setup.card.paymentMethodId, await pro(false), "k6"), /cannot take card payments/);
});

test("a card saved for one household cannot be read back by another", async () => {
  const { setup } = await household("visa");
  assert.ok(setup.ok);
  const other = await double.createCustomer({ email: "o@fixture.local", name: "O", householdId: "h2" });
  const si = await double.createSetupIntent(other);
  await double.confirmSetupWithTestCard(si.id, "visa");
  assert.deepEqual(await double.completeSetup(si.id, "cus_someone_else"), { ok: false, message: "That card was saved for a different account." });
});
