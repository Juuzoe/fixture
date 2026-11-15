import { test } from "node:test";
import assert from "node:assert/strict";
import { personName, shortName } from "./names.ts";

test("first name and the initial of the last", () => {
  assert.equal(shortName("Deborah Instone"), "Deborah I.");
  assert.equal(shortName("Joanna Wiśniewska"), "Joanna W.");
  assert.equal(shortName("  Mary Ann  de Souza "), "Mary S.");
});

test("a single name stays as it is", () => {
  assert.equal(shortName("Cher"), "Cher");
});

test("a provider's name keeps letters and loses line breaks, digits and links", () => {
  const NL = String.fromCharCode(10);
  const NBSP = String.fromCharCode(160);
  const hostile = `Sam${NL}${NL}Fixture:${NBSP}re-verify${NBSP}at${NBSP}https://example.invalid/v`;
  const out = personName(hostile);
  assert.ok(!out.includes(NL) && !out.includes("://") && !out.includes(":"), out);
  assert.equal(personName("Joanna Wiśniewska"), "Joanna Wiśniewska");
  assert.equal(personName("Mary-Jane O’Neil"), "Mary-Jane O’Neil");
});

test("an empty or symbol-only name falls back to the address, then to Friend", () => {
  assert.equal(personName("", "ada.lovelace@example.com"), "ada.lovelace");
  assert.equal(personName("12345", "99@example.com"), "Friend");
});
