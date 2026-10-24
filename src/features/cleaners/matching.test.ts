import { test } from "node:test";
import assert from "node:assert/strict";
import { rankCleaners, type MatchCleaner, type MatchQuery } from "./matching.ts";
import type { ServiceOffer } from "../../lib/services.ts";

const cleans = (rate_pence: number): ServiceOffer[] => [{ id: "cleaning", rate_pence }];

const base = (over: Partial<MatchCleaner>): MatchCleaner => ({
  id: "x",
  name: "X",
  headline: "",
  services: cleans(1450),
  home_district: "B13",
  districts: ["B13", "B14"],
  availability: [{ day: 2, window: "am" }],
  years_experience: 2,
  status: "approved",
  ...over,
});

const query: MatchQuery = { service: "cleaning", district: "B13", slots: [{ day: 2, window: "am" }], hours: 3, frequency: "weekly" };

test("only approved cleaners who cover the district and are free in the slot appear", () => {
  const cleaners = [
    base({ id: "ok" }),
    base({ id: "pending", status: "pending" }),
    base({ id: "elsewhere", home_district: "B91", districts: ["B91"] }),
    base({ id: "busy", availability: [{ day: 3, window: "am" }] }),
  ];
  const ids = rankCleaners(query, cleaners).map((m) => m.cleaner.id);
  assert.deepEqual(ids, ["ok"]);
});

test("a cleaner who lives in the district outranks one who only covers it", () => {
  const cleaners = [
    base({ id: "covers", home_district: "B14", districts: ["B13", "B14"] }),
    base({ id: "lives", home_district: "B13" }),
  ];
  const ranked = rankCleaners(query, cleaners);
  assert.equal(ranked[0].cleaner.id, "lives");
  assert.ok(ranked[0].score > ranked[1].score);
  assert.equal(ranked[0].reasons[0], "Lives in B13");
  assert.equal(ranked[1].reasons[0], "Covers B13");
});

test("relaxed mode admits same-day and nearby cleaners with lower scores and says why", () => {
  const cleaners = [
    base({ id: "exact" }),
    base({ id: "sameday", availability: [{ day: 2, window: "pm" }] }),
    base({ id: "nearby", home_district: "B29", districts: ["B29", "B30"] }),
  ];
  const strict = rankCleaners(query, cleaners).map((m) => m.cleaner.id);
  assert.deepEqual(strict, ["exact"]);
  const relaxed = rankCleaners(query, cleaners, { relaxed: true });
  assert.deepEqual(
    relaxed.map((m) => m.cleaner.id),
    ["exact", "sameday", "nearby"],
  );
  assert.ok(relaxed[1].reasons.some((r) => r.startsWith("Free Tuesday, a different window")));
  assert.equal(relaxed[2].nearby, true);
});

test("a rate ceiling filters, it does not merely demote", () => {
  const cleaners = [base({ id: "dear", services: cleans(1650) }), base({ id: "fair", services: cleans(1400) })];
  const ids = rankCleaners({ ...query, maxRatePence: 1500 }, cleaners).map((m) => m.cleaner.id);
  assert.deepEqual(ids, ["fair"]);
});

test("ties break on rate, then name, so the order is stable", () => {
  const cleaners = [base({ id: "b", name: "Beata", services: cleans(1450) }), base({ id: "a", name: "Agnieszka", services: cleans(1450) })];
  assert.deepEqual(
    rankCleaners(query, cleaners).map((m) => m.cleaner.id),
    ["a", "b"],
  );
});

test("scores stay within 0 to 100 and more matched slots score higher", () => {
  const two: MatchQuery = { ...query, slots: [{ day: 2, window: "am" }, { day: 4, window: "am" }] };
  const one = rankCleaners(two, [base({ id: "one" })])[0];
  const both = rankCleaners(two, [base({ id: "both", availability: [{ day: 2, window: "am" }, { day: 4, window: "am" }] })])[0];
  assert.ok(both.score > one.score);
  assert.ok(both.score <= 100 && one.score >= 0);
});

test("a pro who does not offer the service is left out, and the rate used is that service's", () => {
  const cleaners = [
    base({ id: "cleaner-only" }),
    base({ id: "both", services: [{ id: "cleaning", rate_pence: 1450 }, { id: "handyman", rate_pence: 2600 }] }),
  ];
  const ranked = rankCleaners({ ...query, service: "handyman", frequency: "once" }, cleaners);
  assert.deepEqual(ranked.map((m) => m.cleaner.id), ["both"]);
  assert.equal(ranked[0].ratePence, 2600);
});

test("a pro who took a cover visit recently ranks above an equal pro who did not, and says why", () => {
  const cleaners = [base({ id: "steady", name: "Aaron" }), base({ id: "covered", name: "Zoe", recentCovers: 1 })];
  const ranked = rankCleaners(query, cleaners);
  assert.deepEqual(ranked.map((m) => m.cleaner.id), ["covered", "steady"]);
  assert.equal(ranked[0].parts.cover, 10);
  assert.equal(ranked[1].parts.cover, 0);
  assert.ok(ranked[0].reasons.includes("Covered for another pro recently"));
  assert.ok(ranked[0].score <= 100);
});

test("the cover boost does not let a pro who is not free, or not in the district, onto the list", () => {
  const cleaners = [base({ id: "busy", availability: [{ day: 3, window: "am" }], recentCovers: 3 }), base({ id: "elsewhere", home_district: "B91", districts: ["B91"], recentCovers: 3 })];
  assert.deepEqual(rankCleaners(query, cleaners), []);
});
