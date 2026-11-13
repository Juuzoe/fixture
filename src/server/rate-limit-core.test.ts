import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { hit, resetHits } from "./rate-limit-core.ts";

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
