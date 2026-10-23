import { test } from "node:test";
import assert from "node:assert/strict";
import { parseMarkdown, safeHref } from "./markdown-parse.ts";

test("headings, paragraphs, lists, quotes and rules become blocks", () => {
  const blocks = parseMarkdown("# Title\n\nFirst line\nsame paragraph\n\n- one\n- two\n\n1. a\n2. b\n\n> said\n\n---\n\n### Small");
  assert.deepEqual(
    blocks.map((b) => b.kind),
    ["h2", "p", "ul", "ol", "quote", "hr", "h3"],
  );
  assert.deepEqual(blocks[1], { kind: "p", text: "First line same paragraph" });
  assert.deepEqual(blocks[2], { kind: "ul", items: ["one", "two"] });
});

test("only site paths, https and mailto are allowed as links", () => {
  assert.equal(safeHref("/pricing"), "/pricing");
  assert.equal(safeHref("https://www.gov.uk/dbs"), "https://www.gov.uk/dbs");
  assert.equal(safeHref("mailto:hello@fixture.example"), "mailto:hello@fixture.example");
  assert.equal(safeHref("javascript:alert(1)"), null);
  assert.equal(safeHref("//evil.example"), null);
  assert.equal(safeHref("http://insecure.example"), null);
});
