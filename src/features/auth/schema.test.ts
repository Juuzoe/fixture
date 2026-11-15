import { test } from "node:test";
import assert from "node:assert/strict";
import { safeNext, SignUpSchema } from "./schema.ts";

const BACKSLASH = String.fromCharCode(92);
const TAB = String.fromCharCode(9);
const NEWLINE = String.fromCharCode(10);

test("a path on this site is kept, with its query and fragment", () => {
  assert.equal(safeNext("/pros/abc?service=cleaning&slots=2am#book"), "/pros/abc?service=cleaning&slots=2am#book");
  assert.equal(safeNext("/verify-email?token=abc"), "/verify-email?token=abc");
});

test("anything that would leave the site falls back", () => {
  const leaving = [
    "https://evil.example",
    "//evil.example",
    `/${BACKSLASH}evil.example`,
    `/${TAB}/evil.example`,
    `/${NEWLINE}/evil.example`,
    `${BACKSLASH}${BACKSLASH}evil.example`,
    "javascript:alert(1)",
    "",
    undefined,
  ];
  for (const next of leaving) assert.equal(safeNext(next), "/home", JSON.stringify(next));
});

test("a dot segment that resolves to two leading slashes falls back", () => {
  for (const next of ["/..//evil.example", "/.//evil.example", "/%2e%2e//evil.example", "/pros/..//evil.example", "/pros/../..//evil.example/x"]) {
    assert.equal(safeNext(next), "/home", next);
  }
});

test("safeNext's answer is a path on this site, and the same when asked again", () => {
  for (const next of ["/..//evil.example", "/pros/abc?x=1#b", "/a/../b", "//evil.example"]) {
    const once = safeNext(next);
    assert.ok(once.startsWith("/") && !once.startsWith("//"), next);
    assert.equal(safeNext(once), once, next);
  }
});

test("an encoded tab is a path segment, not a tab", () => {
  assert.equal(safeNext("/%09/evil.example"), "/%09/evil.example");
});

test("a name takes letters of any script and refuses line breaks and symbols", () => {
  const base = { role: "cleaner", email: "a@b.co", phone: "07700 900123", password: "long-enough" };
  for (const name of ["Joanna Wiśniewska", "Mary-Jane O’Neil", "Seán Ó Briain", "J. R. Smith"]) {
    assert.equal(SignUpSchema.safeParse({ ...base, name }).success, true, name);
  }
  for (const name of [`Fixture${NEWLINE}${NEWLINE}Your payouts are paused`, "Bob <b>", "http://evil.example"]) {
    assert.equal(SignUpSchema.safeParse({ ...base, name }).success, false, name);
  }
});
