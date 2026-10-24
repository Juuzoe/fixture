// What Fixture asks of a payment provider, in its own words. Two implementations: Stripe (stripe-gateway.ts), and the
// offline test double (test-double.ts) used when no Stripe key is set, which is how the end-to-end tests run.
// Amounts are integer pence in GBP throughout.

export type CardSummary = { paymentMethodId: string; brand: string; last4: string };

export type SetupResult = { ok: true; card: CardSummary } | { ok: false; message: string };

/** A hold on the household's card for one visit, as the provider reports it. */
export type HoldState =
  | { status: "held"; paymentIntentId: string; expiresAt: string | null }
  /** The bank wants the household to confirm, which they can only do with the page open. */
  | { status: "needs_authentication"; paymentIntentId: string; message: string }
  | { status: "declined"; paymentIntentId: string | null; message: string }
  | { status: "captured"; paymentIntentId: string; capturedPence: number; feePence: number }
  | { status: "released"; paymentIntentId: string; expired: boolean };

export type PayoutsStatus = "onboarding" | "enabled" | "restricted";

export type HoldInput = {
  amountPence: number;
  /** Fixture's fee, kept as the application fee when the hold is captured in full. */
  feePence: number;
  customerId: string;
  paymentMethodId: string;
  /** The pro's connected account: the pro's share lands there, and they are the merchant the household sees. */
  destinationAccountId: string;
  description: string;
  metadata: Record<string, string>;
  idempotencyKey: string;
};

export interface PaymentGateway {
  readonly mode: "stripe" | "test-double";
  createCustomer(input: { email: string; name: string; householdId: string }): Promise<string>;
  /** A SetupIntent for one card, to be charged later without the household present. */
  createSetupIntent(customerId: string): Promise<{ id: string; clientSecret: string }>;
  /** Reads back a SetupIntent the household confirmed, refusing one that belongs to another customer. */
  completeSetup(setupIntentId: string, customerId: string): Promise<SetupResult>;
  createPayoutAccount(input: { email: string; proId: string }): Promise<string>;
  onboardingLink(input: { accountId: string; refreshUrl: string; returnUrl: string }): Promise<string>;
  /** The pro's own Stripe dashboard, where their payouts are. Null where there is none. */
  dashboardLink(accountId: string): Promise<string | null>;
  payoutsStatus(accountId: string): Promise<PayoutsStatus>;
  placeHold(input: HoldInput): Promise<HoldState>;
  readHold(paymentIntentId: string): Promise<HoldState>;
  /** For the household to confirm a hold their bank stopped, on the page. */
  holdClientSecret(paymentIntentId: string): Promise<string>;
  /** Takes some or all of a hold; the rest is released. The fee is what Fixture keeps of what is taken. */
  capture(input: { paymentIntentId: string; amountPence: number; feePence: number; idempotencyKey: string }): Promise<{ capturedPence: number; feePence: number }>;
  release(paymentIntentId: string, idempotencyKey: string): Promise<void>;
}
