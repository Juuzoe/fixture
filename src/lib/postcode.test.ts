import { test } from "node:test";
import assert from "node:assert/strict";
import { areaOf, districtOf, normalisePostcode, sortDistricts } from "./postcode.ts";

test("normalises spacing and case", () => {
  assert.equal(normalisePostcode("b152tt"), "B15 2TT");
  assert.equal(normalisePostcode(" B15  2TT "), "B15 2TT");
  assert.equal(normalisePostcode("WS9 8AA"), "WS9 8AA");
  assert.equal(normalisePostcode("SW1A 1AA"), "SW1A 1AA");
});

test("rejects things that are not postcodes", () => {
  assert.equal(normalisePostcode("B15"), null);
  assert.equal(normalisePostcode("hello"), null);
  assert.equal(normalisePostcode("12345"), null);
});

test("district from a full postcode or a bare district", () => {
  assert.equal(districtOf("B15 2TT"), "B15");
  assert.equal(districtOf("b91 3gj"), "B91");
  assert.equal(districtOf("b13"), "B13");
  assert.equal(districtOf("SW1A 1AA"), "SW1A");
  assert.equal(districtOf("not a postcode"), null);
});

test("area letters", () => {
  assert.equal(areaOf("B15"), "B");
  assert.equal(areaOf("WS9"), "WS");
  assert.equal(areaOf("SW1A"), "SW");
});

test("sorts districts numerically within an area", () => {
  assert.deepEqual(sortDistricts(["B91", "B13", "B9", "WS1", "B1"]), ["B1", "B9", "B13", "B91", "WS1"]);
});
