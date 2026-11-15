import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { errorFacts, MORE_KINDS_MESSAGE, NEW_KINDS_PER_PLACE_PER_DAY, recordErrorKind, routePattern, scrubErrorText } from "./server-errors.ts";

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

// From the security audit of 15 November 2026, run 3: an anonymous request that sends a public server action a body
// that is not JSON, or an id that does not exist, makes an error quoting what it sent. Every request was a new row.

const viaJson = (body: string) => {
  try {
    JSON.parse(body);
    return "";
  } catch (e) {
    return errorFacts(e).message;
  }
};
const viaReference = (id: string) =>
  errorFacts(new Error(`The Server Reference ID did not match the expected format. Received ${JSON.stringify(id)}. Read more: https://nextjs.org/docs/messages/failed-to-find-server-action`)).message;

test("errors that quote what a request sent are one kind, whatever was sent", () => {
  assert.notEqual(viaJson("qwertyuiopasdfghjklz"), "");
  assert.equal(viaJson("qwertyuiopasdfghjklz"), viaJson("zxcvbnmlkjhgfdsapoiu"));
  assert.equal(viaReference("a".repeat(90)), viaReference("b".repeat(90)));
  assert.equal(errorFacts(new Error('Failed to find Server Action "7f3a9c2e1b5d8f4a6c0e9b2d7a1f3c5e8b4d6a2c0e"')).message, 'Failed to find Server Action "…"');
  assert.equal(errorFacts(new Error("Unknown action k3m9p2qx7hd4f8g2j6n1")).message, "Unknown action …");
  // What the code itself says is kept, so the list still tells one fault from another.
  assert.equal(errorFacts(new TypeError("Cannot read properties of undefined (reading 'name')")).message, "TypeError: Cannot read properties of undefined (reading '…')");
  assert.equal(errorFacts(new Error("Visit k3m9p2qx7hd4 could not be held")).message, "Visit k3m9p2qx7hd4 could not be held");
});

function errorTable(): { db: DatabaseSync; rows: () => { message: string; count: number }[] } {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync(new URL("../server/db/migrations/0013_server_errors.sql", import.meta.url), "utf8"));
  const rows = () => (db.prepare("SELECT message, count FROM server_errors ORDER BY first_at, message").all() as { message: string; count: number }[]).map((r) => ({ message: r.message, count: Number(r.count) }));
  return { db, rows };
}

test("one place adds a few new kinds of error a day; the rest are counted on one row, and other places keep theirs", () => {
  const { db, rows } = errorTable();
  const store = {
    one: (sql: string, ...p: string[]) => db.prepare(sql).get(...p) as { n: number } | undefined,
    run: (sql: string, ...p: string[]) => db.prepare(sql).run(...p),
  };
  let n = 0;
  const id = () => `e${++n}`;
  const at = new Date("2026-11-15T10:00:00.000Z");
  const signIn = { source: "action", route: "/sign-in", digest: "" };
  for (let i = 0; i < 25; i++) recordErrorKind(store, { ...signIn, message: `odd text ${i}` }, at, id);
  recordErrorKind(store, { ...signIn, message: "odd text 0" }, at, id);
  const kept = rows();
  assert.equal(kept.length, NEW_KINDS_PER_PLACE_PER_DAY + 1);
  assert.deepEqual(kept.find((r) => r.message === "odd text 0"), { message: "odd text 0", count: 2 });
  assert.deepEqual(kept.find((r) => r.message === MORE_KINDS_MESSAGE), { message: MORE_KINDS_MESSAGE, count: 25 - NEW_KINDS_PER_PLACE_PER_DAY });
  // The payment round's errors are another place, and still get their own row.
  recordErrorKind(store, { source: "job", route: "payment round: hold", message: "Stripe is down", digest: "" }, at, id);
  assert.ok(rows().some((r) => r.message === "Stripe is down"));
  // A day later the place may list new kinds again.
  recordErrorKind(store, { ...signIn, message: "something new" }, new Date(at.getTime() + 86_400_001), id);
  assert.ok(rows().some((r) => r.message === "something new"));
});

test("something thrown that is not an error still gets a row", () => {
  assert.deepEqual(errorFacts("plain text"), { message: "plain text", digest: "" });
  assert.deepEqual(errorFacts(undefined), { message: "An error with no message", digest: "" });
  assert.deepEqual(errorFacts({ digest: "abc" }), { message: "An error with no message", digest: "abc" });
});
