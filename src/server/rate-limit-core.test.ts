import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { hit, pickClientIp, resetHits } from "./rate-limit-core.ts";

beforeEach(resetHits);

test("blocks after max attempts inside the window", () => {
  for (let i = 0; i < 3; i++) assert.equal(hit("a", 3, 1000, i), true);
  assert.equal(hit("a", 3, 1000, 10), false);
});

test("keys are independent", () => {
  for (let i = 0; i < 3; i++) hit("a", 3, 1000, i);
  assert.equal(hit("b", 3, 1000, 10), true);
});

test("allows again once old attempts leave the window", () => {
  for (let i = 0; i < 3; i++) hit("a", 3, 1000, i);
  assert.equal(hit("a", 3, 1000, 1500), true);
});

test("a flood of new keys in one bucket leaves another bucket's count alone", () => {
  for (let i = 0; i < 8; i++) hit("signin-email:a@b.co", 8, 900_000, i);
  for (let i = 0; i < 25_000; i++) hit(`events:visitor-${i}`, 600, 3_600_000, 100 + i);
  assert.equal(hit("signin-email:a@b.co", 8, 900_000, 30_000), false);
});

test("two visitors through the same proxy chain get different keys", () => {
  // The CDN appends the visitor, our proxy appends the CDN: two hops.
  const a = pickClientIp("203.0.113.5, 198.51.100.1", 2, "10.0.0.1");
  const b = pickClientIp("203.0.113.9, 198.51.100.1", 2, "10.0.0.1");
  assert.equal(a, "203.0.113.5");
  assert.equal(b, "203.0.113.9");
  assert.notEqual(a, b);
});

test("a forged extra X-Forwarded-For value does not change the key", () => {
  assert.equal(pickClientIp("203.0.113.5, 198.51.100.1", 2, "x"), "203.0.113.5");
  assert.equal(pickClientIp("6.6.6.6, 203.0.113.5, 198.51.100.1", 2, "x"), "203.0.113.5");
  assert.equal(pickClientIp("1.1.1.1, 2.2.2.2, 203.0.113.5", 1, "x"), "203.0.113.5");
});

test("with no header, an untrusted header or a short chain, the socket address is used", () => {
  assert.equal(pickClientIp(null, 1, "192.0.2.7"), "192.0.2.7");
  assert.equal(pickClientIp("", 1, "192.0.2.7"), "192.0.2.7");
  assert.equal(pickClientIp("6.6.6.6", 0, "192.0.2.7"), "192.0.2.7");
  assert.equal(pickClientIp("6.6.6.6", 2, "192.0.2.7"), "192.0.2.7");
  assert.equal(pickClientIp("6.6.6.6", Number.NaN, "192.0.2.7"), "192.0.2.7");
});
