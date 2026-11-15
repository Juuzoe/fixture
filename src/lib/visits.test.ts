import { test } from "node:test";
import assert from "node:assert/strict";
import {
  canChangeFreely,
  cancellationCharge,
  captureIsDue,
  datesToPlan,
  firstVisitDate,
  holdIsDue,
  holdMayBeTried,
  holdNeedsRenewing,
  isLateCancellation,
  isSameCard,
  isTaken,
  londonDate,
  londonTime,
  momentLabel,
  moveAnswerBy,
  moveOptions,
  noShowWindow,
  rhythmLandsOn,
  shouldRetryHold,
  visitLabel,
  visitTimes,
  weekOf,
} from "./visits.ts";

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

// From the security audit of 15 November 2026, run 3: saving the card already on the account, again and again, tried
// every declined hold again on each save, outside the round's once-a-day pacing.
test("a hold is tried outside the round only as the round would try it, and saving the same card again is no new card", () => {
  const tried = "2026-10-26T08:00:00.000Z";
  const later = (h: number) => new Date(new Date(tried).getTime() + h * HOUR);
  const savedBefore = "2026-10-20T08:00:00.000Z";
  // Never tried yet: any path may try it.
  assert.equal(holdMayBeTried("scheduled", null, null, savedBefore, later(0)), true);
  // Declined a minute ago on the card still saved: not again until a day has passed.
  assert.equal(holdMayBeTried("unconfirmed", "declined", tried, savedBefore, later(0.02)), false);
  assert.equal(holdMayBeTried("unconfirmed", "declined", tried, savedBefore, later(24)), true);
  assert.equal(holdMayBeTried("unconfirmed", "authentication", tried, savedBefore, later(1)), false);
  // A different card saved since: at once.
  assert.equal(holdMayBeTried("unconfirmed", "declined", tried, "2026-10-26T08:05:00.000Z", later(0.1)), true);
  // Nothing to pay with, or nobody to pay: checking again costs nothing.
  assert.equal(holdMayBeTried("unconfirmed", "no_card", tried, null, later(0.01)), true);
  assert.equal(holdMayBeTried("unconfirmed", "pro_payouts", tried, savedBefore, later(0.01)), true);

  const visa = { brand: "visa", last4: "0341" };
  assert.equal(isSameCard(null, visa), false);
  assert.equal(isSameCard({ ...visa }, visa), true);
  assert.equal(isSameCard({ brand: "visa", last4: "4242" }, visa), false);
  assert.equal(isSameCard({ brand: "mastercard", last4: "0341" }, visa), false);
});

test("visit labels name the day and the window in London time", () => {
  assert.equal(visitLabel("2026-10-27T08:00:00.000Z", "am"), "Tue 27 Oct, mornings, 8 to 12");
  assert.equal(visitLabel("2026-10-20T15:00:00.000Z", "eve"), "Tue 20 Oct, evenings, 4 to 8");
});

// Skip, move and no-show. The 24-hour line is the one cancellationCharge uses, read from the other side.

test("a visit can be skipped or moved free until exactly 24 hours before its window, and not a minute after", () => {
  const start = "2026-11-17T08:00:00.000Z";
  const before = (minutes: number) => new Date(new Date(start).getTime() - minutes * 60_000);
  assert.equal(canChangeFreely(start, before(24 * 60 + 1)), true);
  assert.equal(canChangeFreely(start, before(24 * 60)), true);
  assert.equal(canChangeFreely(start, before(24 * 60 - 1)), false);
  assert.equal(canChangeFreely(start, before(1)), false);
  // Once the window has opened there is nothing left to skip.
  assert.equal(canChangeFreely(start, before(-30)), false);
  // The two rules never both apply and never both stand aside: free to change, or a late cancellation.
  for (const m of [24 * 60 + 1, 24 * 60, 24 * 60 - 1, 60, -60]) assert.notEqual(canChangeFreely(start, before(m)), isLateCancellation(start, before(m)));
  // Either side of the line, what a household's cancellation costs: nothing, then half.
  assert.equal(cancellationCharge("household", 4569, start, before(24 * 60), true).capturePence, 0);
  assert.equal(cancellationCharge("household", 4569, start, before(24 * 60 - 1), true).capturePence, 2285);
});

test("the 24 hours are elapsed hours, so the line holds on the nights the clocks change", () => {
  // Clocks go back on Sunday 25 October 2026: Saturday to Sunday is 25 hours long. A Sunday 8:00 window is 08:00 UTC.
  const autumn = londonTime("2026-10-25", 8).toISOString();
  assert.equal(autumn, "2026-10-25T08:00:00.000Z");
  // Saturday 9:00 on the wall is 08:00 UTC, 24 elapsed hours before; 8:30 on the wall is 24 and a half.
  assert.equal(canChangeFreely(autumn, londonTime("2026-10-24", 9)), true);
  assert.equal(canChangeFreely(autumn, new Date(londonTime("2026-10-24", 9).getTime() + 60_000)), false);
  assert.equal(canChangeFreely(autumn, at("2026-10-24T07:30:00Z")), true);

  // Clocks go forward on Sunday 28 March 2027: Saturday to Sunday is 23 hours long. A Sunday 8:00 window is 07:00 UTC.
  const spring = londonTime("2027-03-28", 8).toISOString();
  assert.equal(spring, "2027-03-28T07:00:00.000Z");
  // Saturday 8:00 on the wall looks like a full day ahead, and is only 23 hours: already late.
  assert.equal(canChangeFreely(spring, londonTime("2027-03-27", 8)), false);
  assert.equal(canChangeFreely(spring, londonTime("2027-03-27", 7)), true);
  assert.equal(cancellationCharge("household", 4000, spring, londonTime("2027-03-27", 8), true).capturePence, 2000);
});

test("a no-show can be reported from the window opening until 24 hours after it closes", () => {
  const start = "2026-11-17T08:00:00.000Z";
  const end = "2026-11-17T12:00:00.000Z";
  assert.equal(noShowWindow(start, end, at("2026-11-17T07:59:00Z")), "early");
  assert.equal(noShowWindow(start, end, at("2026-11-17T08:00:00Z")), "open");
  assert.equal(noShowWindow(start, end, at("2026-11-17T11:00:00Z")), "open");
  assert.equal(noShowWindow(start, end, at("2026-11-18T12:00:00Z")), "open");
  assert.equal(noShowWindow(start, end, at("2026-11-18T12:01:00Z")), "closed");
  // A Saturday evening window before the clocks go back: it closes at 20:00 BST, and the report stays open for
  // 24 elapsed hours, which is 19:00 on Sunday's wall clock.
  const t = visitTimes("2026-10-24", "eve", 3);
  assert.deepEqual(t, { startsAt: "2026-10-24T15:00:00.000Z", endsAt: "2026-10-24T19:00:00.000Z" });
  assert.equal(noShowWindow(t.startsAt, t.endsAt, londonTime("2026-10-25", 19)), "open");
  assert.equal(noShowWindow(t.startsAt, t.endsAt, new Date(londonTime("2026-10-25", 19).getTime() + 60_000)), "closed");
});

test("a week is Monday to Sunday, in London dates", () => {
  assert.deepEqual(weekOf("2026-11-17"), ["2026-11-16", "2026-11-17", "2026-11-18", "2026-11-19", "2026-11-20", "2026-11-21", "2026-11-22"]);
  assert.deepEqual(weekOf("2026-11-22")[0], "2026-11-16");
  assert.deepEqual(weekOf("2026-11-16")[6], "2026-11-22");
});

test("a visit can move to the pro's free windows in its own week, with a day's notice, and never to where it is", () => {
  const availability = [
    { day: 1, window: "am" },
    { day: 2, window: "am" },
    { day: 2, window: "pm" },
    { day: 4, window: "eve" },
    { day: 7, window: "am" },
  ] as const;
  const visit = { startsAt: "2026-11-17T08:00:00.000Z", hours: 2.5, availability: [...availability] };
  // Asked the Friday before: every free window of that week, in order, except Tuesday morning itself.
  const all = moveOptions({ ...visit, now: at("2026-11-13T18:00:00Z") });
  assert.deepEqual(
    all.map((o) => `${o.date} ${o.window}`),
    ["2026-11-16 am", "2026-11-17 pm", "2026-11-19 eve", "2026-11-22 am"],
  );
  assert.deepEqual(all[1], { date: "2026-11-17", day: 2, window: "pm", startsAt: "2026-11-17T12:00:00.000Z", endsAt: "2026-11-17T16:00:00.000Z" });
  // Asked on the Sunday at 9:00: Monday morning opens in 23 hours, too soon to offer. At 8:00 it is exactly a day off.
  assert.deepEqual(moveOptions({ ...visit, now: at("2026-11-15T09:00:00Z") }).map((o) => `${o.date} ${o.window}`), ["2026-11-17 pm", "2026-11-19 eve", "2026-11-22 am"]);
  assert.equal(moveOptions({ ...visit, now: at("2026-11-15T08:00:00Z") })[0]?.date, "2026-11-16");
  // Never into another week: a Sunday visit has only the windows before it.
  const sunday = moveOptions({ startsAt: "2026-11-22T08:00:00.000Z", hours: 2.5, availability: [...availability], now: at("2026-11-13T18:00:00Z") });
  assert.deepEqual(sunday.map((o) => `${o.date} ${o.window}`), ["2026-11-16 am", "2026-11-17 am", "2026-11-17 pm", "2026-11-19 eve"]);
});

test("a move across the clocks going back lands on the right hour either side", () => {
  // The week of Monday 19 October 2026 ends on the Sunday the clocks go back.
  const options = moveOptions({ startsAt: londonTime("2026-10-20", 8).toISOString(), hours: 3, availability: [{ day: 6, window: "am" }, { day: 7, window: "am" }], now: at("2026-10-16T12:00:00Z") });
  assert.deepEqual(
    options.map((o) => o.startsAt),
    ["2026-10-24T07:00:00.000Z", "2026-10-25T08:00:00.000Z"],
  );
  assert.equal(visitLabel(options[1]!.startsAt, "am"), "Sun 25 Oct, mornings, 8 to 12");
  // A visit longer than its window runs on past it, the same as a planned one.
  assert.equal(moveOptions({ startsAt: londonTime("2026-10-20", 8).toISOString(), hours: 5, availability: [{ day: 7, window: "am" }], now: at("2026-10-16T12:00:00Z") })[0]?.endsAt, "2026-10-25T13:00:00.000Z");
});

test("the pro has until half a day before the earlier of the two windows to answer a move", () => {
  const from = "2026-11-17T08:00:00.000Z";
  assert.equal(moveAnswerBy(from, "2026-11-19T16:00:00.000Z").toISOString(), "2026-11-16T20:00:00.000Z");
  assert.equal(moveAnswerBy(from, "2026-11-16T08:00:00.000Z").toISOString(), "2026-11-15T20:00:00.000Z");
  assert.equal(momentLabel(moveAnswerBy(from, "2026-11-19T16:00:00.000Z")), "Mon 16 Nov, 20:00");
  // In summer the same instant reads an hour later on the wall.
  assert.equal(momentLabel(at("2026-07-06T19:00:00Z")), "Mon 6 Jul, 20:00");
});

test("another arrangement takes a window only on the dates its rhythm lands on, beyond what is planned for it", () => {
  // Planned up to Tuesday 8 December. Up to then its visits are read instead; after, the rhythm decides.
  assert.equal(rhythmLandsOn("weekly", "2026-12-08", "2026-12-08"), false);
  assert.equal(rhythmLandsOn("weekly", "2026-12-08", "2026-12-15"), true);
  assert.equal(rhythmLandsOn("fortnightly", "2026-12-08", "2026-12-15"), false);
  assert.equal(rhythmLandsOn("fortnightly", "2026-12-08", "2026-12-22"), true);
  assert.equal(rhythmLandsOn("monthly", "2026-12-08", "2026-12-22"), false);
  assert.equal(rhythmLandsOn("monthly", "2026-12-08", "2027-01-05"), true);
  // A one-off has no rhythm. A regular one with nothing planned yet is assumed to be there.
  assert.equal(rhythmLandsOn("once", "2026-12-08", "2026-12-15"), false);
  assert.equal(rhythmLandsOn("weekly", null, "2026-12-15"), true);
  // Across the clocks changing a week is still seven dates.
  assert.equal(rhythmLandsOn("weekly", "2026-10-20", "2026-10-27"), true);
});

test("a window is taken by a visit that overlaps it, or by another regular due then", () => {
  const option = { date: "2026-11-19", day: 4, window: "pm", startsAt: "2026-11-19T12:00:00.000Z", endsAt: "2026-11-19T16:00:00.000Z" } as const;
  assert.equal(isTaken(option, [], []), false);
  // A five-hour morning visit runs into the afternoon; a morning one that ends at noon does not.
  assert.equal(isTaken(option, [{ startsAt: "2026-11-19T08:00:00.000Z", endsAt: "2026-11-19T13:00:00.000Z" }], []), true);
  assert.equal(isTaken(option, [{ startsAt: "2026-11-19T08:00:00.000Z", endsAt: "2026-11-19T12:00:00.000Z" }], []), false);
  assert.equal(isTaken(option, [{ startsAt: "2026-11-19T16:00:00.000Z", endsAt: "2026-11-19T20:00:00.000Z" }], []), false);
  // Another household's Thursday afternoons: planned up to that date, its visits are the answer (none here: it was skipped).
  assert.equal(isTaken(option, [], [{ day: 4, window: "pm", frequency: "weekly", lastPlanned: "2026-11-26" }]), false);
  // Not planned that far yet: the rhythm says it is due.
  assert.equal(isTaken(option, [], [{ day: 4, window: "pm", frequency: "weekly", lastPlanned: "2026-11-12" }]), true);
  assert.equal(isTaken(option, [], [{ day: 4, window: "pm", frequency: "fortnightly", lastPlanned: "2026-11-12" }]), false);
  assert.equal(isTaken(option, [], [{ day: 4, window: "am", frequency: "weekly", lastPlanned: "2026-11-12" }]), false);
});
