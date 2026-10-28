import { test } from "node:test";
import assert from "node:assert/strict";
import { isRetryable, MAX_ATTEMPTS, SECRET_KINDS } from "./policy.ts";

const now = new Date("2026-10-28T12:00:00Z");
const ago = (minutes: number) => new Date(now.getTime() - minutes * 60_000).toISOString();

test("an email that has not gone out is tried again until it has had five tries", () => {
  assert.equal(isRetryable({ status: "pending", attempts: 0, kind: "request-new", created_at: ago(5) }, now), true);
  assert.equal(isRetryable({ status: "failed", attempts: MAX_ATTEMPTS - 1, kind: "request-new", created_at: ago(5) }, now), true);
  assert.equal(isRetryable({ status: "failed", attempts: MAX_ATTEMPTS, kind: "request-new", created_at: ago(5) }, now), false);
  assert.equal(isRetryable({ status: "sent", attempts: 1, kind: "request-new", created_at: ago(5) }, now), false);
});

test("a link is not sent once it has stopped working; a booking notice is, for three days", () => {
  assert.equal(isRetryable({ status: "pending", attempts: 0, kind: "password-reset", created_at: ago(59) }, now), true);
  assert.equal(isRetryable({ status: "pending", attempts: 0, kind: "password-reset", created_at: ago(61) }, now), false);
  assert.equal(isRetryable({ status: "pending", attempts: 0, kind: "email-verify", created_at: ago(23 * 60) }, now), true);
  assert.equal(isRetryable({ status: "pending", attempts: 0, kind: "email-verify", created_at: ago(25 * 60) }, now), false);
  assert.equal(isRetryable({ status: "failed", attempts: 2, kind: "booking-confirmation", created_at: ago(2 * 24 * 60) }, now), true);
  assert.equal(isRetryable({ status: "failed", attempts: 2, kind: "booking-confirmation", created_at: ago(4 * 24 * 60) }, now), false);
});

test("the admin's outbox hides the emails that carry a sign-in link", () => {
  assert.ok(SECRET_KINDS.has("password-reset"));
  assert.ok(SECRET_KINDS.has("email-verify"));
  assert.ok(!SECRET_KINDS.has("booking-confirmation"));
});
