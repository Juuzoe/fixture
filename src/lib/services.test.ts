import { test } from "node:test";
import assert from "node:assert/strict";
import { hoursOptions, isUsualRate, parseOffersJson, parseServiceParam, rateOptions, SERVICES } from "./services.ts";

test("every service's defaults sit inside its own bands", () => {
  for (const s of SERVICES) {
    assert.ok(s.rate.min <= s.rate.default && s.rate.default <= s.rate.max, `${s.id} rate`);
    assert.ok(s.hours.min <= s.hours.default && s.hours.default <= s.hours.max, `${s.id} hours`);
    assert.ok(s.frequencies.includes(s.defaultFrequency), `${s.id} frequency`);
    assert.ok(rateOptions(s).includes(s.rate.default), `${s.id} rate step`);
    assert.ok(hoursOptions(s).includes(s.hours.default), `${s.id} hours step`);
  }
});

test("the usual range is guidance: pros may pick rates either side of it", () => {
  const cleaning = parseServiceParam("cleaning");
  const choices = rateOptions(cleaning);
  assert.ok(choices.some((p) => p < cleaning.rate.min), "below the usual range");
  assert.ok(choices.some((p) => p > cleaning.rate.max), "above the usual range");
  assert.ok(isUsualRate(cleaning, 1450));
  assert.ok(!isUsualRate(cleaning, 1900));
});

test("unknown service links fall back to regular cleaning", () => {
  assert.equal(parseServiceParam("plumbing").id, "cleaning");
  assert.equal(parseServiceParam(undefined).id, "cleaning");
});

test("stored offers drop anything that is not a known service with a whole-pence rate", () => {
  const offers = parseOffersJson('[{"id":"cleaning","rate_pence":1450},{"id":"gas","rate_pence":3000},{"id":"ironing","rate_pence":"14"}]');
  assert.deepEqual(offers, [{ id: "cleaning", rate_pence: 1450 }]);
  assert.deepEqual(parseOffersJson("not json"), []);
});

// From the security audit of 15 November 2026, run 3: a stored list padded with copies counted each copy as another pro.
test("a stored list of offers keeps one per service, the first, however many copies it holds", () => {
  const copies = Array.from({ length: 5000 }, (_, i) => ({ id: i % 2 ? "ironing" : "cleaning", rate_pence: 1400 + (i % 3) * 50 }));
  assert.deepEqual(parseOffersJson(JSON.stringify(copies)), [
    { id: "cleaning", rate_pence: 1400 },
    { id: "ironing", rate_pence: 1450 },
  ]);
});
