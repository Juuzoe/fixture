import { test } from "node:test";
import assert from "node:assert/strict";
import type Stripe from "stripe";
import { stripeGateway } from "./stripe-gateway.ts";

type Call = { method: string; params: unknown; options: unknown };

/** A Stripe client that records each request and answers from a script, so no request leaves the machine. */
function stubStripe(answers: Record<string, (params: unknown) => unknown>) {
  const calls: Call[] = [];
  const resource = (name: string) =>
    new Proxy(
      {},
      {
        get: (_t, method: string) => async (...args: unknown[]) => {
          const key = `${name}.${method}`;
          // retrieve(id, params) and capture(id, params, options) carry the id first.
          const params = typeof args[0] === "string" ? { id: args[0], ...(args[1] as object) } : args[0];
          const options = typeof args[0] === "string" ? args[2] : args[1];
          calls.push({ method: key, params, options });
          const answer = answers[key];
          if (!answer) throw new Error(`Unexpected call ${key}`);
          return answer(params);
        },
      },
    );
  const client = {
    customers: resource("customers"),
    setupIntents: resource("setupIntents"),
    accounts: resource("accounts"),
    accountLinks: resource("accountLinks"),
    paymentIntents: resource("paymentIntents"),
  } as unknown as Stripe;
  return { client, calls };
}

const holdInput = {
  amountPence: 4569,
  feePence: 944,
  customerId: "cus_1",
  paymentMethodId: "pm_1",
  destinationAccountId: "acct_pro",
  description: "Regular cleaning with Agnieszka Nowak, Tue 27 Oct, mornings, 8 to 12",
  metadata: { visit_id: "v1", introduction_id: "i1" },
  idempotencyKey: "visit-v1-hold-1",
};

test("a hold is a manual-capture, off-session destination charge on behalf of the pro, with Fixture's fee as the application fee", async () => {
  const { client, calls } = stubStripe({
    "paymentIntents.create": () => ({ id: "pi_1", status: "requires_capture", latest_charge: { payment_method_details: { card: { capture_before: 1_793_000_000 } } } }),
  });
  const state = await stripeGateway(client).placeHold(holdInput);
  assert.deepEqual(state, { status: "held", paymentIntentId: "pi_1", expiresAt: new Date(1_793_000_000 * 1000).toISOString() });
  const call = calls[0]!;
  assert.equal(call.method, "paymentIntents.create");
  assert.deepEqual(call.options, { idempotencyKey: "visit-v1-hold-1" });
  const p = call.params as Record<string, unknown>;
  assert.equal(p.amount, 4569);
  assert.equal(p.currency, "gbp");
  assert.equal(p.capture_method, "manual");
  assert.equal(p.confirm, true);
  assert.equal(p.off_session, true);
  assert.equal(p.customer, "cus_1");
  assert.equal(p.payment_method, "pm_1");
  assert.equal(p.application_fee_amount, 944);
  assert.deepEqual(p.transfer_data, { destination: "acct_pro" });
  assert.equal(p.on_behalf_of, "acct_pro");
  assert.deepEqual(p.allowed_payment_method_types, ["card"]);
});

test("a card error off-session becomes a decline, or a hold the household must confirm", async () => {
  const declined = stubStripe({
    "paymentIntents.create": () => {
      throw Object.assign(new Error("Your card has insufficient funds."), { type: "StripeCardError", code: "card_declined", payment_intent: { id: "pi_2" } });
    },
  });
  assert.deepEqual(await stripeGateway(declined.client).placeHold(holdInput), { status: "declined", paymentIntentId: "pi_2", message: "Your card has insufficient funds." });

  const auth = stubStripe({
    "paymentIntents.create": () => {
      throw Object.assign(new Error("This payment requires authentication."), { type: "StripeCardError", code: "authentication_required", payment_intent: { id: "pi_3" } });
    },
  });
  assert.deepEqual(await stripeGateway(auth.client).placeHold(holdInput), { status: "needs_authentication", paymentIntentId: "pi_3", message: "This payment requires authentication." });
});

test("anything that is not a card error is thrown, so the round retries it", async () => {
  const outage = stubStripe({
    "paymentIntents.create": () => {
      throw Object.assign(new Error("Connection reset"), { type: "StripeConnectionError" });
    },
  });
  await assert.rejects(stripeGateway(outage.client).placeHold(holdInput), /Connection reset/);
});

test("a capture names the amount and the application fee; a late cancellation passes a fee of zero", async () => {
  const { client, calls } = stubStripe({ "paymentIntents.capture": (p) => ({ amount_received: (p as { amount_to_capture: number }).amount_to_capture, application_fee_amount: (p as { application_fee_amount: number }).application_fee_amount }) });
  const g = stripeGateway(client);
  assert.deepEqual(await g.capture({ paymentIntentId: "pi_1", amountPence: 4569, feePence: 944, idempotencyKey: "visit-v1-capture" }), { capturedPence: 4569, feePence: 944 });
  assert.deepEqual(await g.capture({ paymentIntentId: "pi_2", amountPence: 2285, feePence: 0, idempotencyKey: "visit-v2-late-cancel" }), { capturedPence: 2285, feePence: 0 });
  assert.deepEqual(calls[1]!.params, { id: "pi_2", amount_to_capture: 2285, application_fee_amount: 0 });
  assert.deepEqual(calls[1]!.options, { idempotencyKey: "visit-v2-late-cancel" });
});

test("a pro's account is Express, with Fixture paying Stripe's fees, able to take cards and receive transfers", async () => {
  const { client, calls } = stubStripe({ "accounts.create": () => ({ id: "acct_new" }) });
  assert.equal(await stripeGateway(client).createPayoutAccount({ email: "pro@fixture.local", proId: "p1" }), "acct_new");
  const p = calls[0]!.params as Record<string, unknown>;
  assert.equal(p.country, "GB");
  assert.deepEqual(p.controller, { stripe_dashboard: { type: "express" }, fees: { payer: "application" }, losses: { payments: "application" }, requirement_collection: "stripe" });
  assert.deepEqual(p.capabilities, { card_payments: { requested: true }, transfers: { requested: true } });
  assert.deepEqual(calls[0]!.options, { idempotencyKey: "account-p1" });
});

test("a saved card is read back from the SetupIntent, and refused when it belongs to another customer or did not succeed", async () => {
  const si = (customer: string, status: string) => ({ id: "seti_1", customer, status, payment_method: { id: "pm_9", card: { brand: "visa", last4: "4242" } }, last_setup_error: status === "succeeded" ? null : { message: "Your card was declined." } });
  const mine = stubStripe({ "setupIntents.retrieve": () => si("cus_1", "succeeded") });
  assert.deepEqual(await stripeGateway(mine.client).completeSetup("seti_1", "cus_1"), { ok: true, card: { paymentMethodId: "pm_9", brand: "visa", last4: "4242" } });
  const theirs = stubStripe({ "setupIntents.retrieve": () => si("cus_other", "succeeded") });
  assert.equal((await stripeGateway(theirs.client).completeSetup("seti_1", "cus_1")).ok, false);
  const failed = stubStripe({ "setupIntents.retrieve": () => si("cus_1", "requires_payment_method") });
  assert.deepEqual(await stripeGateway(failed.client).completeSetup("seti_1", "cus_1"), { ok: false, message: "Your card was declined." });
});

test("payouts read as enabled only when Stripe can both charge for and pay the pro", async () => {
  const status = async (a: object) => stripeGateway(stubStripe({ "accounts.retrieve": () => a }).client).payoutsStatus("acct_1");
  assert.equal(await status({ charges_enabled: true, payouts_enabled: true, details_submitted: true }), "enabled");
  assert.equal(await status({ charges_enabled: false, payouts_enabled: false, details_submitted: true }), "restricted");
  assert.equal(await status({ charges_enabled: false, payouts_enabled: false, details_submitted: false }), "onboarding");
});

test("a hold Stripe released by itself reads as lapsed, one Fixture released does not", async () => {
  const read = async (pi: object) => stripeGateway(stubStripe({ "paymentIntents.retrieve": () => pi }).client).readHold("pi_1");
  assert.deepEqual(await read({ id: "pi_1", status: "canceled", cancellation_reason: "automatic" }), { status: "released", paymentIntentId: "pi_1", expired: true });
  assert.deepEqual(await read({ id: "pi_1", status: "canceled", cancellation_reason: "requested_by_customer" }), { status: "released", paymentIntentId: "pi_1", expired: false });
  assert.deepEqual(await read({ id: "pi_1", status: "succeeded", amount_received: 4569, application_fee_amount: 944 }), { status: "captured", paymentIntentId: "pi_1", capturedPence: 4569, feePence: 944 });
});
