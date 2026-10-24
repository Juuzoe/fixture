// Stripe's own test cards, with the behaviour Stripe documents for each (docs.stripe.com/testing). The offline test
// double behaves the same way, so a flow tested against it behaves the same against Stripe in test mode.

export type TestCard = {
  key: "visa" | "hold-declined" | "always-authenticate" | "declined";
  number: string;
  brand: string;
  last4: string;
  /** What happens, in the words shown on the picker. */
  says: string;
  setup: "ok" | "declined";
  hold: "ok" | "declined" | "authenticate";
};

export const TEST_CARDS: readonly TestCard[] = [
  { key: "visa", number: "4242 4242 4242 4242", brand: "visa", last4: "4242", says: "Saves, and every hold succeeds", setup: "ok", hold: "ok" },
  { key: "hold-declined", number: "4000 0000 0000 0341", brand: "visa", last4: "0341", says: "Saves, then every hold is declined", setup: "ok", hold: "declined" },
  { key: "always-authenticate", number: "4000 0027 6000 3184", brand: "visa", last4: "3184", says: "Saves, then the bank asks to confirm every hold", setup: "ok", hold: "authenticate" },
  { key: "declined", number: "4000 0000 0000 0002", brand: "visa", last4: "0002", says: "Declined when saved", setup: "declined", hold: "declined" },
];

export function testCard(key: string): TestCard | undefined {
  return TEST_CARDS.find((c) => c.key === key);
}
