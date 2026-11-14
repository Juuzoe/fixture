import assert from "node:assert/strict";
import { test } from "node:test";
import { setupChecks, setupLeft, type SetupFacts } from "./setup-checks.ts";

/** A server with everything in place. */
const READY: SetupFacts = {
  siteAddress: true,
  supportEmail: true,
  payments: "stripe-live",
  webhookSecrets: 2,
  mailProvider: true,
  mailFromIsExample: false,
  google: true,
  apple: false,
  reviewsPublic: false,
  searchIndexing: false,
  seededAccounts: 0,
};

const byId = (f: SetupFacts) => Object.fromEntries(setupChecks(f).map((c) => [c.id, c]));

test("a server with everything in place has nothing left to do", () => {
  assert.equal(setupLeft(setupChecks(READY)), 0);
});

test("reviews, search engines and the sign-in buttons are the owner's choice, never a thing left to do", () => {
  const all = byId({ ...READY, google: false, apple: false, reviewsPublic: false, searchIndexing: false });
  assert.equal(all.reviews.state, "choice");
  assert.equal(all.search.state, "choice");
  assert.equal(all["sign-in"].state, "choice");
  assert.equal(setupLeft(Object.values(all)), 0);
});

test("the server as it stood on 14 November 2026: no contact address, the stand-in, no provider, seeded accounts", () => {
  const checks = setupChecks({ ...READY, supportEmail: false, payments: "stand-in", webhookSecrets: 0, mailProvider: false, mailFromIsExample: true, seededAccounts: 31 });
  assert.equal(setupLeft(checks), 4);
  const c = Object.fromEntries(checks.map((x) => [x.id, x]));
  assert.match(c["support-email"].detail, /hello@fixture\.example, which receives nothing/);
  assert.match(c.payments.detail, /no money moves/);
  assert.match(c["seeded-accounts"].detail, /^31 accounts .* are in this database/);
  // The stand-in takes no events, so a missing signing secret is not a second thing to do.
  assert.equal(c.webhook, undefined);
});

test("Stripe keys with no signing secret is its own thing to do", () => {
  const c = byId({ ...READY, payments: "stripe-test", webhookSecrets: 0 });
  assert.equal(c.payments.state, "todo");
  assert.equal(c.webhook.state, "todo");
  assert.equal(byId({ ...READY, webhookSecrets: 1 }).webhook.detail, "One signing secret is set, so Stripe's events are accepted.");
});

test("a provider with the shipped sender address is still a thing to do", () => {
  assert.equal(byId({ ...READY, mailFromIsExample: true }).email.state, "todo");
  assert.equal(byId(READY).email.state, "done");
});

test("no command ever carries a secret's value: a secret is asked for by name only", () => {
  for (const c of setupChecks({ ...READY, payments: "stand-in", mailProvider: false, webhookSecrets: 0 })) {
    if (c.command && /STRIPE_SECRET_KEY|RESEND_API_KEY|STRIPE_WEBHOOK_SECRET/.test(c.command)) assert.doesNotMatch(c.command, /=/);
  }
});

test("one seeded account reads as one", () => {
  assert.match(byId({ ...READY, seededAccounts: 1 })["seeded-accounts"].detail, /^1 account from the seed script \(@fixture\.local\) is in this database/);
});
