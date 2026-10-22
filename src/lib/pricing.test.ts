import { test } from "node:test";
import assert from "node:assert/strict";
import { cheapestFrequency, FEE_RULES, marketMultiplier, quoteFee, type FeeInput } from "./pricing.ts";

const balanced = { demand: 4, supply: 4 };
const job = (over: Partial<FeeInput> = {}): FeeInput => ({ ratePence: 1450, hours: 2.5, frequency: "fortnightly", market: balanced, proRegulars: 3, ...over });

test("a balanced fortnightly job pays the starting percentage, rounded to 5p", () => {
  const q = quoteFee(job());
  assert.equal(q.feePerHourPence, 375); // 26% of £14.50 = £3.77, to the nearest 5p
  assert.equal(q.pricePerHourPence, 1825);
  assert.equal(q.proSharePence, 3625);
  assert.equal(q.feePence, 938);
  assert.equal(q.totalPence, 3625 + 938);
  assert.equal(q.limitedBy, null);
});

test("weekly work costs less than fortnightly, which costs less than a one-off", () => {
  const weekly = quoteFee(job({ frequency: "weekly" })).feePerHourPence;
  const fortnightly = quoteFee(job()).feePerHourPence;
  const once = quoteFee(job({ frequency: "once" })).feePerHourPence;
  assert.ok(weekly < fortnightly && fortnightly < once);
});

test("busy districts cost more, quiet ones less, within the published band", () => {
  assert.equal(marketMultiplier({ demand: 0, supply: 9 }), FEE_RULES.market.min);
  assert.equal(marketMultiplier({ demand: 3, supply: 3 }), 1);
  assert.equal(marketMultiplier({ demand: 60, supply: 2 }), FEE_RULES.market.max);
  assert.equal(marketMultiplier({ demand: 0, supply: 0 }), 1, "no data reads as balanced");
});

test("a new pro's bookings carry a lower fee, and the factor says why", () => {
  const established = quoteFee(job());
  const fresh = quoteFee(job({ proRegulars: 0 }));
  assert.ok(fresh.feePerHourPence < established.feePerHourPence);
  assert.ok(fresh.factors.some((f) => f.key === "pro"));
  assert.ok(!established.factors.some((f) => f.key === "pro"));
});

test("the floor, the cap and the per-visit minimum hold and are reported", () => {
  const cheap = quoteFee(job({ ratePence: 800, frequency: "weekly", proRegulars: 0, market: { demand: 0, supply: 20 } }));
  assert.equal(cheap.feePerHourPence, FEE_RULES.floorPerHourPence);
  assert.ok(cheap.limitedBy === "floor" || cheap.limitedBy === "minimum");
  const dear = quoteFee(job({ ratePence: 4000, frequency: "once", market: { demand: 50, supply: 1 } }));
  assert.equal(dear.feePerHourPence, FEE_RULES.capPerHourPence);
  assert.equal(dear.limitedBy, "cap");
  const short = quoteFee(job({ hours: 1, frequency: "weekly" }));
  assert.equal(short.feePence, FEE_RULES.minPerVisitPence);
  assert.equal(short.limitedBy, "minimum");
});

test("the household is not an input: the same job always gets the same fee", () => {
  assert.deepEqual(quoteFee(job()), quoteFee(job()));
});

test("the cheapest rhythm a service allows is used for From prices", () => {
  assert.equal(cheapestFrequency(["once"]), "once");
  assert.equal(cheapestFrequency(["monthly", "fortnightly", "once"]), "fortnightly");
  assert.equal(cheapestFrequency(["weekly", "fortnightly"]), "weekly");
});
