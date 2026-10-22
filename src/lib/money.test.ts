import { test } from "node:test";
import assert from "node:assert/strict";
import { formatPence, penceToInput } from "./money.ts";

test("formats pence as pounds with two decimals", () => {
  assert.equal(formatPence(1850), "£18.50");
  assert.equal(formatPence(1400), "£14.00");
  assert.equal(formatPence(5088), "£50.88");
});

test("pence become a decimal string for inputs", () => {
  assert.equal(penceToInput(1450), "14.50");
  assert.equal(penceToInput(600), "6.00");
});
