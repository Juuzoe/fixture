import assert from "node:assert/strict";
import { test } from "node:test";
import { errorFacts, routePattern, scrubErrorText } from "./server-errors.ts";

test("an email address in an error's text is not stored", () => {
  assert.equal(scrubErrorText("No user for priya@example.co.uk in the session"), "No user for [email] in the session");
  assert.equal(scrubErrorText("UNIQUE constraint failed: users.email"), "UNIQUE constraint failed: users.email");
});

test("a phone or card number is not stored, a date and an id are", () => {
  assert.equal(scrubErrorText("Could not text 07700 900123 about the visit"), "Could not text [number] about the visit");
  assert.equal(scrubErrorText("Card 4242 4242 4242 4242 declined"), "Card [number] declined");
  assert.equal(scrubErrorText("Visit k3m9p2qx7hd4 starts 2026-11-14T09:00:00.000Z"), "Visit k3m9p2qx7hd4 starts 2026-11-14T09:00:00.000Z");
});

test("the text is one line and no longer than 300 characters", () => {
  assert.equal(scrubErrorText("first line\n   second line\tthird"), "first line second line third");
  assert.equal(scrubErrorText("x".repeat(900)).length, 300);
});

test("an error gives its message, its type when it has one, and Next's reference", () => {
  assert.deepEqual(errorFacts(new Error("boom")), { message: "boom", digest: "" });
  assert.deepEqual(errorFacts(new TypeError("x is not a function")), { message: "TypeError: x is not a function", digest: "" });
  assert.deepEqual(errorFacts(Object.assign(new Error("render failed"), { digest: "1234567890" })), { message: "render failed", digest: "1234567890" });
});

test("a route is listed by its pattern, without the folders and file name the code is laid out in", () => {
  assert.equal(routePattern("/(site)/(app)/introductions/[id]/page"), "/introductions/[id]");
  assert.equal(routePattern("/api/stripe/webhook/route"), "/api/stripe/webhook");
  assert.equal(routePattern("/(site)/(marketing)/page"), "/");
  assert.equal(routePattern("/admin/board"), "/admin/board");
});

test("something thrown that is not an error still gets a row", () => {
  assert.deepEqual(errorFacts("plain text"), { message: "plain text", digest: "" });
  assert.deepEqual(errorFacts(undefined), { message: "An error with no message", digest: "" });
  assert.deepEqual(errorFacts({ digest: "abc" }), { message: "An error with no message", digest: "abc" });
});
