// The gateway on Stripe Connect, with Express accounts for pros and destination charges for visits: the charge is
// made on Fixture's platform account on behalf of the pro, the pro's share is transferred to their account, and
// Fixture keeps its fee as the application fee. Stripe takes its own fees from Fixture's balance, never from the pro.
// Takes the client as an argument, so the tests can check every request without a network.
import type Stripe from "stripe";
import type { HoldState, PaymentGateway, PayoutsStatus } from "./gateway.ts";

/** A Stripe API error, read by shape: the SDK's classes are not needed to tell a card decline from an outage. */
type StripeErrorShape = { type?: string; code?: string; message?: string; payment_intent?: { id: string } };

function cardError(e: unknown): StripeErrorShape | null {
  const err = e as StripeErrorShape;
  return err && typeof err === "object" && err.type === "StripeCardError" ? err : null;
}

function holdFromIntent(pi: Stripe.PaymentIntent): HoldState {
  switch (pi.status) {
    case "requires_capture": {
      const charge = typeof pi.latest_charge === "object" ? pi.latest_charge : null;
      const before = charge?.payment_method_details?.card?.capture_before;
      return { status: "held", paymentIntentId: pi.id, expiresAt: before ? new Date(before * 1000).toISOString() : null };
    }
    case "succeeded":
      return { status: "captured", paymentIntentId: pi.id, capturedPence: pi.amount_received, feePence: pi.application_fee_amount ?? 0 };
    case "canceled":
      return { status: "released", paymentIntentId: pi.id, expired: pi.cancellation_reason === "automatic" };
    case "requires_action":
      return { status: "needs_authentication", paymentIntentId: pi.id, message: "Your bank wants you to confirm this hold." };
    default: {
      // Off-session, a bank that wants the household present fails the attempt with authentication_required.
      const err = pi.last_payment_error;
      if (err?.code === "authentication_required") return { status: "needs_authentication", paymentIntentId: pi.id, message: err.message ?? "Your bank wants you to confirm this hold." };
      return { status: "declined", paymentIntentId: pi.id, message: err?.message ?? "The card was declined." };
    }
  }
}

export function stripeGateway(stripe: Stripe): PaymentGateway {
  return {
    mode: "stripe",

    async createCustomer({ email, name, householdId }) {
      const c = await stripe.customers.create({ email, name, metadata: { household_id: householdId } }, { idempotencyKey: `customer-${householdId}` });
      return c.id;
    },

    async createSetupIntent(customerId) {
      const si = await stripe.setupIntents.create({ customer: customerId, usage: "off_session", allowed_payment_method_types: ["card"] });
      if (!si.client_secret) throw new Error(`SetupIntent ${si.id} came back without a client secret`);
      return { id: si.id, clientSecret: si.client_secret };
    },

    async completeSetup(setupIntentId, customerId) {
      const si = await stripe.setupIntents.retrieve(setupIntentId, { expand: ["payment_method"] });
      const owner = typeof si.customer === "string" ? si.customer : si.customer?.id;
      if (owner !== customerId) return { ok: false, message: "That card was saved for a different account." };
      if (si.status !== "succeeded") return { ok: false, message: si.last_setup_error?.message ?? "The card was not confirmed. Try again." };
      const pm = si.payment_method;
      if (!pm || typeof pm === "string" || !pm.card) return { ok: false, message: "Only cards can be saved." };
      return { ok: true, card: { paymentMethodId: pm.id, brand: pm.card.brand, last4: pm.card.last4 } };
    },

    async createPayoutAccount({ email, proId }) {
      const account = await stripe.accounts.create(
        {
          country: "GB",
          email,
          business_type: "individual",
          // Express: Stripe runs onboarding and the pro's dashboard; Fixture pays Stripe's fees and carries losses.
          controller: { stripe_dashboard: { type: "express" }, fees: { payer: "application" }, losses: { payments: "application" }, requirement_collection: "stripe" },
          capabilities: { card_payments: { requested: true }, transfers: { requested: true } },
          // 7349 is cleaning and maintenance. Pros have no website, so the description stands in for one.
          business_profile: { mcc: "7349", product_description: "Home services booked through Fixture" },
          metadata: { pro_id: proId },
        },
        { idempotencyKey: `account-${proId}` },
      );
      return account.id;
    },

    async onboardingLink({ accountId, refreshUrl, returnUrl }) {
      const link = await stripe.accountLinks.create({
        account: accountId,
        type: "account_onboarding",
        refresh_url: refreshUrl,
        return_url: returnUrl,
        collection_options: { fields: "eventually_due" },
      });
      return link.url;
    },

    async dashboardLink(accountId) {
      const link = await stripe.accounts.createLoginLink(accountId);
      return link.url;
    },

    async payoutsStatus(accountId): Promise<PayoutsStatus> {
      const a = await stripe.accounts.retrieve(accountId);
      if (a.charges_enabled && a.payouts_enabled) return "enabled";
      return a.details_submitted ? "restricted" : "onboarding";
    },

    async placeHold(input) {
      try {
        const pi = await stripe.paymentIntents.create(
          {
            amount: input.amountPence,
            currency: "gbp",
            customer: input.customerId,
            payment_method: input.paymentMethodId,
            allowed_payment_method_types: ["card"],
            capture_method: "manual",
            confirm: true,
            off_session: true,
            application_fee_amount: input.feePence,
            transfer_data: { destination: input.destinationAccountId },
            // The pro is the merchant of record: Fixture is the disclosed agent that introduces and collects.
            on_behalf_of: input.destinationAccountId,
            description: input.description,
            metadata: input.metadata,
            expand: ["latest_charge"],
          },
          { idempotencyKey: input.idempotencyKey },
        );
        return holdFromIntent(pi);
      } catch (e) {
        const card = cardError(e);
        if (!card) throw e;
        const id = card.payment_intent?.id ?? null;
        if (card.code === "authentication_required" && id) return { status: "needs_authentication", paymentIntentId: id, message: card.message ?? "Your bank wants you to confirm this hold." };
        return { status: "declined", paymentIntentId: id, message: card.message ?? "The card was declined." };
      }
    },

    async readHold(paymentIntentId) {
      return holdFromIntent(await stripe.paymentIntents.retrieve(paymentIntentId, { expand: ["latest_charge"] }));
    },

    async holdClientSecret(paymentIntentId) {
      const pi = await stripe.paymentIntents.retrieve(paymentIntentId);
      if (!pi.client_secret) throw new Error(`PaymentIntent ${pi.id} has no client secret`);
      return pi.client_secret;
    },

    async capture({ paymentIntentId, amountPence, feePence, idempotencyKey }) {
      const pi = await stripe.paymentIntents.capture(paymentIntentId, { amount_to_capture: amountPence, application_fee_amount: feePence }, { idempotencyKey });
      return { capturedPence: pi.amount_received, feePence: pi.application_fee_amount ?? 0 };
    },

    async release(paymentIntentId, idempotencyKey) {
      try {
        await stripe.paymentIntents.cancel(paymentIntentId, {}, { idempotencyKey });
      } catch (e) {
        // Already released, by an earlier attempt or by the hold lapsing, is what was wanted.
        const pi = await stripe.paymentIntents.retrieve(paymentIntentId);
        if (pi.status !== "canceled") throw e;
      }
    },
  };
}
