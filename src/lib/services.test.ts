import { test } from "node:test";
import assert from "node:assert/strict";
import { fromPricePence, hoursOptions, parseOffersJson, parseServiceParam, rateOptions, SERVICES } from "./services.ts";

test("every service's defaults sit inside its own bands", () => {
  for (const s of SERVICES) {
    assert.ok(s.rate.min <= s.rate.default && s.rate.default <= s.rate.max, `${s.id} rate`);
    assert.ok(s.hours.min <= s.hours.default && s.hours.default <= s.hours.max, `${s.id} hours`);
    assert.ok(s.frequencies.includes(s.defaultFrequency), `${s.id} frequency`);
    assert.ok(rateOptions(s).includes(s.rate.default), `${s.id} rate step`);
    assert.ok(hoursOptions(s).includes(s.hours.default), `${s.id} hours step`);
  }
});

test("the from-price is the bottom of the band plus the fixed fee", () => {
  assert.equal(fromPricePence(parseServiceParam("cleaning")), 1350 + 400);
  assert.equal(fromPricePence(parseServiceParam("handyman")), 2000 + 400);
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
