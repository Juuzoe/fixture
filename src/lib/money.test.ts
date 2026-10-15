import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanerSharePence, feePence, formatPence, pricePerHourPence, visitPricePence } from "./money.ts";

test("formats pence as pounds with two decimals", () => {
  assert.equal(formatPence(1850), "£18.50");
  assert.equal(formatPence(1400), "£14.00");
  assert.equal(formatPence(5088), "£50.88");
});

test("price is rate plus the fixed fee", () => {
  assert.equal(pricePerHourPence(1450), 1850);
  assert.equal(pricePerHourPence(1350), 1750);
});

test("a 2.5 hour visit at £14.50 costs £46.25, cleaner keeps £36.25, fee £10.00", () => {
  assert.equal(visitPricePence(1450, 2.5), 4625);
  assert.equal(cleanerSharePence(1450, 2.5), 3625);
  assert.equal(feePence(2.5), 1000);
  assert.equal(visitPricePence(1450, 2.5), cleanerSharePence(1450, 2.5) + feePence(2.5));
});
