import "server-only";
import type Stripe from "stripe";
import { env } from "./env";
import type { PaymentGateway } from "@/features/payments/gateway";
import { stripeGateway } from "@/features/payments/stripe-gateway";
import { testDouble, type TestDouble } from "@/features/payments/test-double";

const g = globalThis as unknown as { __fixturePayments?: PaymentGateway };

/** Which gateway runs, without loading it: for pages that only need to know. */
export function paymentsMode(): PaymentGateway["mode"] {
  return env.STRIPE_SECRET_KEY ? "stripe" : "test-double";
}

/**
 * Stripe in test mode when a key is set; otherwise the offline test double. env.ts refuses live keys, so in this
 * build no real card is ever charged, whichever one runs. The SDK is loaded only when it is used: it is large, and the
 * double never needs it.
 */
export async function payments(): Promise<PaymentGateway> {
  if (g.__fixturePayments) return g.__fixturePayments;
  if (env.STRIPE_SECRET_KEY) {
    const { default: StripeClient } = await import("stripe");
    g.__fixturePayments = stripeGateway(new StripeClient(env.STRIPE_SECRET_KEY, { appInfo: { name: "Fixture" }, maxNetworkRetries: 2 }));
  } else {
    g.__fixturePayments = testDouble();
  }
  return g.__fixturePayments;
}

/** The double, for the few steps it plays itself: the card form's test cards, the bank's confirm, Stripe's onboarding. */
export async function paymentsDouble(): Promise<TestDouble | null> {
  const p = await payments();
  return p.mode === "test-double" ? (p as TestDouble) : null;
}

/** What the browser needs to show the right card form. The publishable key is public by design. */
export function cardFormConfig(): { mode: "stripe"; publishableKey: string } | { mode: "test-double" } {
  return env.STRIPE_SECRET_KEY && env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
    ? { mode: "stripe", publishableKey: env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY }
    : { mode: "test-double" };
}

/** Verifies a webhook against every configured endpoint secret. Throws when none matches. Needs no API key. */
export async function verifyWebhook(payload: string, signature: string): Promise<Stripe.Event> {
  if (env.STRIPE_WEBHOOK_SECRET.length === 0) throw new Error("STRIPE_WEBHOOK_SECRET is not set");
  const { default: StripeClient } = await import("stripe");
  let last: unknown;
  for (const secret of env.STRIPE_WEBHOOK_SECRET) {
    try {
      return StripeClient.webhooks.constructEvent(payload, signature, secret);
    } catch (e) {
      last = e;
    }
  }
  throw last;
}
