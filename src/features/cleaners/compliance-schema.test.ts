import { test } from "node:test";
import assert from "node:assert/strict";
import { ageOn, maskRef, rtwHolds, RtwSchema, TaxDetailsSchema } from "./compliance-schema.ts";

const tax = {
  legal_name: "Jane Doe",
  date_of_birth: "1990-05-01",
  address_line: "1 High Street, Birmingham",
  postcode: "b15 2tt",
  ni_number: "",
  utr: "",
  vat_number: "",
};

test("tax details need a National Insurance number or a UTR", () => {
  const none = TaxDetailsSchema.safeParse(tax);
  assert.equal(none.success, false);
  assert.equal(none.error?.issues[0]?.path[0], "ni_number");
  assert.equal(TaxDetailsSchema.safeParse({ ...tax, utr: "12345 67890" }).success, true);
  const ni = TaxDetailsSchema.parse({ ...tax, ni_number: "ab 12 34 56 c" });
  assert.equal(ni.ni_number, "AB123456C");
  // HMRC's own sample prefix QQ is never issued, so it is refused like any other unused prefix.
  assert.equal(TaxDetailsSchema.safeParse({ ...tax, ni_number: "QQ123456C" }).success, false);
  assert.equal(ni.postcode, "B15 2TT");
});

test("tax details refuse a malformed reference and an under-18", () => {
  assert.equal(TaxDetailsSchema.safeParse({ ...tax, ni_number: "GB123456A" }).success, false);
  assert.equal(TaxDetailsSchema.safeParse({ ...tax, utr: "123" }).success, false);
  assert.equal(TaxDetailsSchema.safeParse({ ...tax, utr: "1234567890", vat_number: "GB12" }).success, false);
  const young = new Date();
  young.setUTCFullYear(young.getUTCFullYear() - 17);
  assert.equal(TaxDetailsSchema.safeParse({ ...tax, utr: "1234567890", date_of_birth: young.toISOString().slice(0, 10) }).success, false);
});

test("age counts the birthday itself", () => {
  const now = new Date("2026-05-01T12:00:00Z");
  assert.equal(ageOn("2008-05-01", now), 18);
  assert.equal(ageOn("2008-05-02", now), 17);
});

test("a reference is masked to its last two characters", () => {
  assert.equal(maskRef("AB123456C"), "•••••••6C");
  assert.equal(maskRef("AB"), "AB");
});

test("a right-to-work check needs a method and a date not in the future; expiry is optional", () => {
  const ok = RtwSchema.parse({ cleanerId: "c1", method: "share_code", checked_on: "2026-01-10", expires_on: "" });
  assert.equal(ok.expires_on, null);
  assert.equal(RtwSchema.safeParse({ cleanerId: "c1", method: "selfie", checked_on: "2026-01-10" }).success, false);
  assert.equal(RtwSchema.safeParse({ cleanerId: "c1", method: "passport_uk", checked_on: "2999-01-01" }).success, false);
});

test("a check holds with no expiry or until its expiry day, inclusive", () => {
  assert.equal(rtwHolds(undefined, "2026-06-01"), false);
  assert.equal(rtwHolds({ expires_on: null }, "2026-06-01"), true);
  assert.equal(rtwHolds({ expires_on: "2026-06-01" }, "2026-06-01"), true);
  assert.equal(rtwHolds({ expires_on: "2026-05-31" }, "2026-06-01"), false);
});
