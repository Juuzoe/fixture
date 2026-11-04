import { test } from "node:test";
import assert from "node:assert/strict";
import { shortName } from "./names.ts";

test("first name and the initial of the last", () => {
  assert.equal(shortName("Deborah Instone"), "Deborah I.");
  assert.equal(shortName("Joanna Wiśniewska"), "Joanna W.");
  assert.equal(shortName("  Mary Ann  de Souza "), "Mary S.");
});

test("a single name stays as it is", () => {
  assert.equal(shortName("Cher"), "Cher");
});
