// The offline stand-in for Stripe, used whenever STRIPE_SECRET_KEY is unset: in development without keys, and in the
// end-to-end tests, which must run without a network. It keeps its own ledger of customers, cards, accounts and holds,
// checks what Stripe would check (a capture within the hold, a hold only to an account that can be paid, one result
// per idempotency key), and treats each test card the way Stripe documents it. It never moves money.
//
// Its table is created on first use and never by a migration, so a database that only ever talks to Stripe has none.
// No "server-only" here: the unit tests drive it directly.
import { db } from "../../server/db/connection.ts";
import { newId } from "../../lib/ids.ts";
import type { HoldState, PaymentGateway, PayoutsStatus } from "./gateway.ts";
import { testCard, type TestCard } from "./test-cards.ts";

/** How long a hold lasts before the card network releases it, as for an online card payment. */
export const DOUBLE_HOLD_DAYS = 7;

type Customer = { email: string; name: string };
type SetupIntent = { customer: string; status: "requires_payment_method" | "succeeded"; payment_method: string | null; error: string | null };
type PaymentMethod = { customer: string; card: TestCard["key"] };
type Account = { email: string; status: PayoutsStatus };
export type DoubleIntent = {
  amount: number;
  customer: string;
  payment_method: string;
  destination: string;
  application_fee_amount: number;
  status: "requires_payment_method" | "requires_action" | "requires_capture" | "succeeded" | "canceled";
  amount_received: number;
  capture_before: string;
  cancellation_reason: "requested_by_customer" | "automatic" | null;
  description: string;
  metadata: Record<string, string>;
};
type Kinds = { customer: Customer; setup_intent: SetupIntent; payment_method: PaymentMethod; account: Account; payment_intent: DoubleIntent; idempotency: { result: string } };
type Kind = keyof Kinds;

const PREFIX: Record<Exclude<Kind, "idempotency">, string> = { customer: "cus", setup_intent: "seti", payment_method: "pm", account: "acct", payment_intent: "pi" };

let ready = false;
function table(): void {
  if (ready) return;
  db().exec("CREATE TABLE IF NOT EXISTS stripe_test_double (id TEXT PRIMARY KEY, kind TEXT NOT NULL, body TEXT NOT NULL, created_at TEXT NOT NULL)");
  ready = true;
}

function get<K extends Kind>(kind: K, id: string): Kinds[K] {
  table();
  const row = db().prepare("SELECT body FROM stripe_test_double WHERE id = ? AND kind = ?").get(id, kind) as { body: string } | undefined;
  if (!row) throw new Error(`No such ${kind}: '${id}' (test double)`);
  return JSON.parse(row.body) as Kinds[K];
}

function put<K extends Kind>(kind: K, id: string, body: Kinds[K]): void {
  table();
  db()
    .prepare("INSERT INTO stripe_test_double (id, kind, body, created_at) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET body = excluded.body")
    .run(id, kind, JSON.stringify(body), new Date().toISOString());
}

function create<K extends Exclude<Kind, "idempotency">>(kind: K, body: Kinds[K]): string {
  const id = `${PREFIX[kind]}_test_double_${newId(16)}`;
  put(kind, id, body);
  return id;
}

/** Stripe answers a repeated idempotency key with the first answer. */
async function once<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const id = `idem:${key}`;
  table();
  const row = db().prepare("SELECT body FROM stripe_test_double WHERE id = ?").get(id) as { body: string } | undefined;
  if (row) return JSON.parse((JSON.parse(row.body) as { result: string }).result) as T;
  const result = await fn();
  put("idempotency", id, { result: JSON.stringify(result) });
  return result;
}

function cardOf(paymentMethodId: string): TestCard {
  const card = testCard(get("payment_method", paymentMethodId).card);
  if (!card) throw new Error(`Unknown test card on ${paymentMethodId}`);
  return card;
}

/** A hold past its window is released by the network, as Stripe reports it after the fact. */
function lapse(id: string, pi: DoubleIntent): DoubleIntent {
  if (pi.status === "requires_capture" && Date.now() > new Date(pi.capture_before).getTime()) {
    const lapsed = { ...pi, status: "canceled" as const, cancellation_reason: "automatic" as const };
    put("payment_intent", id, lapsed);
    return lapsed;
  }
  return pi;
}

function stateOf(id: string, pi: DoubleIntent): HoldState {
  switch (pi.status) {
    case "requires_capture":
      return { status: "held", paymentIntentId: id, expiresAt: pi.capture_before };
    case "succeeded":
      return { status: "captured", paymentIntentId: id, capturedPence: pi.amount_received, feePence: pi.application_fee_amount };
    case "canceled":
      return { status: "released", paymentIntentId: id, expired: pi.cancellation_reason === "automatic" };
    case "requires_action":
      return { status: "needs_authentication", paymentIntentId: id, message: "Your bank wants you to confirm this hold." };
    case "requires_payment_method":
      return cardOf(pi.payment_method).hold === "authenticate"
        ? { status: "needs_authentication", paymentIntentId: id, message: "Your bank wants you to confirm this hold." }
        : { status: "declined", paymentIntentId: id, message: "Your card was declined." };
  }
}

export type TestDouble = PaymentGateway & {
  /** What Stripe.js does in the browser when the household submits a card. */
  confirmSetupWithTestCard(setupIntentId: string, cardKey: string): Promise<void>;
  /** What the household's bank does when they confirm a hold on the page. */
  authenticateHold(paymentIntentId: string): Promise<void>;
  /** What Stripe's hosted onboarding does when the pro finishes it. */
  finishOnboarding(accountId: string): Promise<void>;
  /** Every hold, for the tests and the admin to read. */
  intent(paymentIntentId: string): DoubleIntent;
};

export function testDouble(): TestDouble {
  return {
    mode: "test-double",

    async createCustomer({ email, name }) {
      return create("customer", { email, name });
    },

    async createSetupIntent(customerId) {
      get("customer", customerId);
      const id = create("setup_intent", { customer: customerId, status: "requires_payment_method", payment_method: null, error: null });
      return { id, clientSecret: `${id}_secret_test_double` };
    },

    async confirmSetupWithTestCard(setupIntentId, cardKey) {
      const si = get("setup_intent", setupIntentId);
      const card = testCard(cardKey);
      if (!card) throw new Error(`Unknown test card '${cardKey}'`);
      if (card.setup === "declined") {
        put("setup_intent", setupIntentId, { ...si, error: "Your card was declined." });
        return;
      }
      const pm = create("payment_method", { customer: si.customer, card: card.key });
      put("setup_intent", setupIntentId, { ...si, status: "succeeded", payment_method: pm, error: null });
    },

    async completeSetup(setupIntentId, customerId) {
      const si = get("setup_intent", setupIntentId);
      if (si.customer !== customerId) return { ok: false, message: "That card was saved for a different account." };
      if (si.status !== "succeeded" || !si.payment_method) return { ok: false, message: si.error ?? "The card was not confirmed. Try again." };
      const card = cardOf(si.payment_method);
      return { ok: true, card: { paymentMethodId: si.payment_method, brand: card.brand, last4: card.last4 } };
    },

    async createPayoutAccount({ email }) {
      return create("account", { email, status: "onboarding" });
    },

    async onboardingLink({ accountId, returnUrl }) {
      get("account", accountId);
      // The double's onboarding is a page of Fixture's own, standing where Stripe's hosted form would be.
      const url = new URL("/account/payouts/test-onboarding", returnUrl);
      url.searchParams.set("account", accountId);
      return url.toString();
    },

    async finishOnboarding(accountId) {
      put("account", accountId, { ...get("account", accountId), status: "enabled" });
    },

    async dashboardLink() {
      return null;
    },

    async payoutsStatus(accountId) {
      return get("account", accountId).status;
    },

    async placeHold(input) {
      return once(input.idempotencyKey, async (): Promise<HoldState> => {
        const pm = get("payment_method", input.paymentMethodId);
        if (pm.customer !== input.customerId) throw new Error(`${input.paymentMethodId} does not belong to ${input.customerId} (test double)`);
        if (get("account", input.destinationAccountId).status !== "enabled") throw new Error(`${input.destinationAccountId} cannot take card payments yet (test double)`);
        if (input.feePence > input.amountPence) throw new Error("The application fee is more than the charge (test double)");
        const hold = cardOf(input.paymentMethodId).hold;
        const id = create("payment_intent", {
          amount: input.amountPence,
          customer: input.customerId,
          payment_method: input.paymentMethodId,
          destination: input.destinationAccountId,
          application_fee_amount: input.feePence,
          status: hold === "ok" ? "requires_capture" : "requires_payment_method",
          amount_received: 0,
          capture_before: new Date(Date.now() + DOUBLE_HOLD_DAYS * 86_400_000).toISOString(),
          cancellation_reason: null,
          description: input.description,
          metadata: input.metadata,
        });
        return stateOf(id, get("payment_intent", id));
      });
    },

    async authenticateHold(paymentIntentId) {
      const pi = get("payment_intent", paymentIntentId);
      if (pi.status !== "requires_payment_method" && pi.status !== "requires_action") throw new Error(`${paymentIntentId} is ${pi.status}, not waiting for the household (test double)`);
      if (cardOf(pi.payment_method).hold === "declined") return;
      put("payment_intent", paymentIntentId, { ...pi, status: "requires_capture" });
    },

    async readHold(paymentIntentId) {
      return stateOf(paymentIntentId, lapse(paymentIntentId, get("payment_intent", paymentIntentId)));
    },

    async holdClientSecret(paymentIntentId) {
      get("payment_intent", paymentIntentId);
      return `${paymentIntentId}_secret_test_double`;
    },

    async capture({ paymentIntentId, amountPence, feePence, idempotencyKey }) {
      return once(idempotencyKey, async () => {
        const pi = lapse(paymentIntentId, get("payment_intent", paymentIntentId));
        if (pi.status !== "requires_capture") throw new Error(`${paymentIntentId} is ${pi.status}; only a hold can be captured (test double)`);
        if (amountPence > pi.amount) throw new Error(`Capturing ${amountPence} from a hold of ${pi.amount} (test double)`);
        if (feePence > amountPence) throw new Error("The application fee is more than the capture (test double)");
        put("payment_intent", paymentIntentId, { ...pi, status: "succeeded", amount_received: amountPence, application_fee_amount: feePence });
        return { capturedPence: amountPence, feePence };
      });
    },

    async release(paymentIntentId, idempotencyKey) {
      await once(idempotencyKey, async () => {
        const pi = get("payment_intent", paymentIntentId);
        if (pi.status === "canceled") return true;
        if (pi.status === "succeeded") throw new Error(`${paymentIntentId} is already captured (test double)`);
        put("payment_intent", paymentIntentId, { ...pi, status: "canceled", cancellation_reason: "requested_by_customer" });
        return true;
      });
    },

    intent(paymentIntentId) {
      return get("payment_intent", paymentIntentId);
    },
  };
}
