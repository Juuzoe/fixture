import { test } from "node:test";
import assert from "node:assert/strict";
import { snippet } from "./seo.ts";

test("a description that fits is left alone", () => {
  assert.equal(snippet("Short and whole."), "Short and whole.");
});

test("a long description ends at the last whole sentence that fits", () => {
  const text = `${"A first sentence that is long enough to matter here, ".repeat(2).trim()}. Then a second sentence that runs on past the limit by quite a long way indeed.`;
  const out = snippet(text);
  assert.ok(out.length <= 160);
  assert.ok(out.endsWith("."));
  assert.ok(!out.includes("Then a second"));
});

test("with no sentence break to use, it ends at a word with an ellipsis", () => {
  const out = snippet("word ".repeat(60).trim());
  assert.ok(out.length <= 161);
  assert.ok(out.endsWith("word…"));
});
