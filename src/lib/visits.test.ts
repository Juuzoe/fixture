import { test } from "node:test";
import assert from "node:assert/strict";
import { cancellationCharge, captureIsDue, datesToPlan, firstVisitDate, holdIsDue, holdNeedsRenewing, londonDate, londonTime, shouldRetryHold, visitLabel, visitTimes } from "./visits.ts";

const HOUR = 3_600_000;
const at = (iso: string) => new Date(iso);

test("London wall-clock times convert to UTC on both sides of the clocks going back", () => {
  // British Summer Time ends on Sunday 25 October 2026.
  assert.equal(londonTime("2026-10-20", 8).toISOString(), "2026-10-20T07:00:00.000Z");
  assert.equal(londonTime("2026-10-27", 8).toISOString(), "2026-10-27T08:00:00.000Z");
  assert.equal(londonTime("2026-03-30", 16).toISOString(), "2026-03-30T15:00:00.000Z");
  assert.equal(londonDate(at("2026-10-20T23:30:00Z")), "2026-10-21");
  assert.equal(londonDate(at("2026-12-20T23:30:00Z")), "2026-12-20");
});

test("a visit is its window, and runs on past it when it is longer", () => {
  assert.deepEqual(visitTimes("2026-10-27", "am", 2.5), { startsAt: "2026-10-27T08:00:00.000Z", endsAt: "2026-10-27T12:00:00.000Z" });
  assert.deepEqual(visitTimes("2026-10-27", "eve", 5), { startsAt: "2026-10-27T16:00:00.000Z", endsAt: "2026-10-27T21:00:00.000Z" });
});

test("the first visit is the slot's next window at least a day after the pro accepts", () => {
  // Accepted on a Monday morning: Tuesday's window opens less than 24 hours later, so the first visit is a week on.
  assert.equal(firstVisitDate(2, "am", at("2026-10-19T10:00:00Z")), "2026-10-27");
  // Accepted early on Sunday: Tuesday morning is more than a day away.
  assert.equal(firstVisitDate(2, "am", at("2026-10-18T06:00:00Z")), "2026-10-20");
  // The same weekday as acceptance, a later window, still a day's notice.
  assert.equal(firstVisitDate(1, "eve", at("2026-10-19T09:00:00Z")), "2026-10-26");
});

test("visits are planned on the rhythm up to four weeks ahead", () => {
  const base = { day: 2 as const, window: "am" as const, acceptedAt: at("2026-10-18T06:00:00Z"), lastPlanned: null, now: at("2026-10-18T06:00:00Z") };
  assert.deepEqual(datesToPlan({ ...base, frequency: "weekly" }), ["2026-10-20", "2026-10-27", "2026-11-03", "2026-11-10"]);
  assert.deepEqual(datesToPlan({ ...base, frequency: "fortnightly" }), ["2026-10-20", "2026-11-03"]);
  assert.deepEqual(datesToPlan({ ...base, frequency: "monthly" }), ["2026-10-20"]);
  assert.deepEqual(datesToPlan({ ...base, frequency: "once" }), ["2026-10-20"]);
  assert.deepEqual(datesToPlan({ ...base, frequency: "once", lastPlanned: "2026-10-20" }), []);
});

test("later rounds continue the rhythm from the last planned visit", () => {
  const plan = datesToPlan({ day: 2, window: "am", frequency: "weekly", acceptedAt: at("2026-10-18T06:00:00Z"), lastPlanned: "2026-11-10", now: at("2026-11-01T09:00:00Z") });
  assert.deepEqual(plan, ["2026-11-17", "2026-11-24"]);
});

test("an arrangement accepted long ago is planned from the next window, keeping its phase, never in the past", () => {
  const plan = datesToPlan({ day: 2, window: "am", frequency: "fortnightly", acceptedAt: at("2026-08-02T06:00:00Z"), lastPlanned: null, now: at("2026-10-18T06:00:00Z") });
  // First window 4 August, then every 14 days: 18 August, ... 13 October, 27 October.
  assert.deepEqual(plan, ["2026-10-27", "2026-11-10"]);
  const once = datesToPlan({ day: 2, window: "am", frequency: "once", acceptedAt: at("2026-08-02T06:00:00Z"), lastPlanned: null, now: at("2026-10-18T06:00:00Z") });
  assert.deepEqual(once, []);
});

test("a hold is placed from six days before the window until it opens", () => {
  const start = "2026-10-27T08:00:00.000Z";
  const now = (hoursBefore: number) => new Date(new Date(start).getTime() - hoursBefore * HOUR);
  assert.equal(holdIsDue(start, now(7 * 24)), false);
  assert.equal(holdIsDue(start, now(6 * 24)), true);
  assert.equal(holdIsDue(start, now(1)), true);
  assert.equal(holdIsDue(start, now(-1)), false);
});

test("a visit is captured once its window has closed", () => {
  assert.equal(captureIsDue("2026-10-27T12:00:00.000Z", at("2026-10-27T11:59:00Z")), false);
  assert.equal(captureIsDue("2026-10-27T12:00:00.000Z", at("2026-10-27T12:00:00Z")), true);
});

test("a hold that lapses before the visit ends is renewed half a day before it lapses", () => {
  const ends = "2026-10-27T12:00:00.000Z";
  assert.equal(holdNeedsRenewing(null, ends, at("2026-10-26T00:00:00Z")), false);
  assert.equal(holdNeedsRenewing("2026-10-28T08:00:00.000Z", ends, at("2026-10-27T11:00:00Z")), false);
  assert.equal(holdNeedsRenewing("2026-10-26T08:00:00.000Z", ends, at("2026-10-25T19:00:00Z")), false);
  assert.equal(holdNeedsRenewing("2026-10-26T08:00:00.000Z", ends, at("2026-10-25T21:00:00Z")), true);
});

test("a household cancelling under 24 hours before pays half, all to the pro; otherwise nothing", () => {
  const start = "2026-10-27T08:00:00.000Z";
  assert.deepEqual(cancellationCharge("household", 4569, start, at("2026-10-26T20:00:00Z"), true), { capturePence: 2285, feePence: 0, late: true });
  assert.deepEqual(cancellationCharge("household", 4569, start, at("2026-10-26T07:00:00Z"), true), { capturePence: 0, feePence: 0, late: false });
  // A pro or Fixture cancelling never costs the household, however late.
  assert.deepEqual(cancellationCharge("pro", 4569, start, at("2026-10-27T07:00:00Z"), true), { capturePence: 0, feePence: 0, late: false });
  assert.deepEqual(cancellationCharge("fixture", 4569, start, at("2026-10-27T07:00:00Z"), true), { capturePence: 0, feePence: 0, late: false });
  // Late, but the visit was never held: there is nothing to take.
  assert.deepEqual(cancellationCharge("household", 4569, start, at("2026-10-26T20:00:00Z"), false), { capturePence: 0, feePence: 0, late: true });
});

test("a declined card is tried again daily, a bank's confirm waits for the household, a new card retries at once", () => {
  const tried = "2026-10-26T08:00:00.000Z";
  const later = (h: number) => new Date(new Date(tried).getTime() + h * HOUR);
  assert.equal(shouldRetryHold("no_card", tried, null, later(1)), true);
  assert.equal(shouldRetryHold("pro_payouts", tried, null, later(1)), true);
  assert.equal(shouldRetryHold("expired", tried, null, later(1)), true);
  assert.equal(shouldRetryHold("declined", tried, null, later(23)), false);
  assert.equal(shouldRetryHold("declined", tried, null, later(24)), true);
  assert.equal(shouldRetryHold("authentication", tried, null, later(72)), false);
  assert.equal(shouldRetryHold("authentication", tried, "2026-10-26T09:00:00.000Z", later(2)), true);
});

test("visit labels name the day and the window in London time", () => {
  assert.equal(visitLabel("2026-10-27T08:00:00.000Z", "am"), "Tue 27 Oct, mornings, 8 to 12");
  assert.equal(visitLabel("2026-10-20T15:00:00.000Z", "eve"), "Tue 20 Oct, evenings, 4 to 8");
});
