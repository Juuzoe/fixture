import { test } from "node:test";
import assert from "node:assert/strict";
import { inboxKey } from "./inbox.ts";

test("plus tags, case and Gmail's dots all land in one inbox", () => {
  const one = inboxKey("jo.bloggs@gmail.com");
  for (const a of ["Jo.Bloggs+fixture@Gmail.com", "jobloggs+1@gmail.com", "j.o.b.l.o.g.g.s@googlemail.com", " jobloggs@GMAIL.COM "]) {
    assert.equal(inboxKey(a), one, a);
  }
});

test("dots matter outside Gmail, and different people stay different", () => {
  assert.notEqual(inboxKey("jo.bloggs@example.co.uk"), inboxKey("jobloggs@example.co.uk"));
  assert.equal(inboxKey("victim+1@example.test"), inboxKey("victim+2@example.test"));
  assert.notEqual(inboxKey("victim@example.test"), inboxKey("other@example.test"));
});
