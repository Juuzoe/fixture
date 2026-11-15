import { test } from "node:test";
import assert from "node:assert/strict";
import { CleanerProfileSchema, documentsChanged, isCalendarDate, offersFromForm, type DocumentFacts } from "./schema.ts";

// From the security audit of 15 November 2026, run 2: an approved pro could clear or retype these and stay approved.

const held: DocumentFacts = { dbs_status: "held", dbs_issued_on: "2026-03-01", insurance_status: "held", insurance_expires_on: "2027-03-01" };

test("a document date must be a real date as the picker sends it", () => {
  assert.equal(isCalendarDate("2027-03-01"), true);
  assert.equal(isCalendarDate("2028-02-29"), true);
  for (const bad of ["2027-02-30", "2026-11-99", "x", "zzzz", "27-03-01", "2027-3-1", "2027-03-01T00:00", "9999-12-31", ""]) {
    assert.equal(isCalendarDate(bad), false, bad);
  }
});

test("the profile form refuses a document date that is not a date, and still allows none", () => {
  const base = {
    headline: "Careful, thorough cleaner",
    years_experience: "3",
    services: [{ id: "cleaning", rate_pence: "1500" }],
    home_district: "B15",
    districts: ["B15"],
    availability: [{ day: 2, window: "am" }],
    dbs_status: "held",
    insurance_status: "held",
  };
  assert.equal(CleanerProfileSchema.safeParse({ ...base, insurance_expires_on: "2027-03-01" }).success, true);
  assert.equal(CleanerProfileSchema.safeParse({ ...base }).success, true);
  const bad = CleanerProfileSchema.safeParse({ ...base, insurance_expires_on: "zzzz" });
  assert.equal(bad.success, false);
  assert.equal(bad.error?.issues[0]?.path[0], "insurance_expires_on");
  assert.equal(CleanerProfileSchema.safeParse({ ...base, dbs_issued_on: "x".repeat(5000) }).success, false);
});

test("any change to either document's status or date counts as a change the admin has not seen", () => {
  assert.equal(documentsChanged(held, { ...held }), false);
  assert.equal(documentsChanged(held, { ...held, insurance_status: "none" }), true);
  assert.equal(documentsChanged(held, { ...held, dbs_status: "applied" }), true);
  assert.equal(documentsChanged(held, { ...held, insurance_expires_on: "2028-03-01" }), true);
  assert.equal(documentsChanged(held, { ...held, insurance_expires_on: null }), true);
  assert.equal(documentsChanged(held, { ...held, dbs_issued_on: null }), true);
  assert.equal(documentsChanged({ ...held, dbs_issued_on: null }, { ...held, dbs_issued_on: null }), false);
});

// From the security audit of 15 November 2026, run 3: a pro could save one service thousands of times. Every copy was a
// rate lookup on the save, and then another pro in the market's supply, the From prices and every /find search.

test("the profile form takes each service once, however many copies of it the request carries", () => {
  // Each get() scans every field for the first match, so one get() per copy was quadratic: 80,000 copies of one
  // service kept the server's only thread busy for about 20 seconds.
  let reads = 0;
  class CountingForm extends FormData {
    override get(name: string) {
      reads++;
      return super.get(name);
    }
  }
  const form = new CountingForm();
  form.append("rate_ironing", "1500");
  for (let i = 0; i < 50_000; i++) form.append("services", i % 2 ? "ironing" : "cleaning");
  form.append("services", "gas");
  form.append("rate_cleaning", "1450");
  const offers = offersFromForm(form);
  assert.ok(reads <= 7, `one rate read per service at most, not per copy (read ${reads} times)`);
  assert.deepEqual(offers, [
    { id: "cleaning", rate_pence: "1450" },
    { id: "ironing", rate_pence: "1500" },
  ]);
});

test("a saved profile offers each service once, and no more than there are services", () => {
  const base = {
    headline: "Careful, thorough cleaner",
    years_experience: "3",
    home_district: "B15",
    districts: ["B15"],
    availability: [{ day: 2, window: "am" }],
    dbs_status: "held",
    insurance_status: "held",
  };
  const once = CleanerProfileSchema.safeParse({ ...base, services: [{ id: "cleaning", rate_pence: "1500" }, { id: "ironing", rate_pence: "1500" }] });
  assert.equal(once.success, true);
  const twice = CleanerProfileSchema.safeParse({ ...base, services: Array.from({ length: 50 }, () => ({ id: "cleaning", rate_pence: "1500" })) });
  assert.equal(twice.success, false);
  assert.equal(twice.error?.issues[0]?.path[0], "services");
  const dup = CleanerProfileSchema.safeParse({ ...base, services: [{ id: "cleaning", rate_pence: "1500" }, { id: "cleaning", rate_pence: "1450" }] });
  assert.equal(dup.success, false);
});
