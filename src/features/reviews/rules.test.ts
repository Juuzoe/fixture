import { test } from "node:test";
import assert from "node:assert/strict";
import { askIsDue, canReview, formatAverage, proofFor, REVIEW_RULES, summarise, summaryFromTotals, summaryLine } from "./rules.ts";
import { HideReviewSchema, ReviewSchema } from "./schema.ts";
import { reviewAskEmail } from "../../server/mail/notices.ts";

const household = { viewerId: "h1", viewerRole: "household", householdId: "h1" };

// Who may review: the eligibility rule.

test("the introduction's household may review once one of its visits is paid for", () => {
  assert.deepEqual(canReview({ ...household, paidVisits: 1 }), { ok: true });
  assert.deepEqual(canReview({ ...household, paidVisits: 7 }), { ok: true });
});

test("no paid visit, no review: a visit that is only planned, held or cancelled does not count", () => {
  assert.deepEqual(canReview({ ...household, paidVisits: 0 }), { ok: false, why: "no-paid-visit" });
});

test("another household cannot review the introduction, however many visits it has had", () => {
  assert.deepEqual(canReview({ viewerId: "h2", viewerRole: "household", householdId: "h1", paidVisits: 3 }), { ok: false, why: "not-yours" });
});

test("the pro and the admin cannot write the household's review for it", () => {
  // A pro's id never equals a household's, but the role is checked on its own so the rule does not rest on that.
  assert.deepEqual(canReview({ viewerId: "h1", viewerRole: "cleaner", householdId: "h1", paidVisits: 3 }), { ok: false, why: "not-yours" });
  assert.deepEqual(canReview({ viewerId: "a1", viewerRole: "admin", householdId: "h1", paidVisits: 3 }), { ok: false, why: "not-yours" });
});

test("an introduction that was not found reads as someone else's, before its visits are looked at", () => {
  assert.deepEqual(canReview({ viewerId: "h1", viewerRole: "household", householdId: "", paidVisits: 0 }), { ok: false, why: "not-yours" });
});

// The score: the average and the count.

test("no reviews is no score at all, never a zero", () => {
  assert.equal(summarise([]), null);
  assert.equal(summaryFromTotals(0, 0), null);
});

test("one review is its own average", () => {
  assert.deepEqual(summarise([4]), { count: 1, average: 4 });
  assert.equal(summaryLine(summarise([4])!), "4.0 from 1 review");
});

test("the average is the mean to one decimal place", () => {
  assert.deepEqual(summarise([5, 4]), { count: 2, average: 4.5 });
  assert.deepEqual(summarise([5, 5, 4]), { count: 3, average: 4.7 });
  assert.deepEqual(summarise([5, 4, 4]), { count: 3, average: 4.3 });
  assert.deepEqual(summarise([1, 2, 3, 4, 5]), { count: 5, average: 3 });
  assert.deepEqual(summarise([5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 4]), { count: 20, average: 5 });
});

test("the average from a count and a sum is the same figure as from the list", () => {
  for (const ratings of [[5], [5, 4], [1, 1, 2], [3, 4, 4, 5, 5, 5, 2]]) {
    assert.deepEqual(summaryFromTotals(ratings.length, ratings.reduce((a, b) => a + b, 0)), summarise(ratings));
  }
});

test("anything that is not a whole score from 1 to 5 is left out of the average", () => {
  assert.deepEqual(summarise([5, 0, 6, 4.5, Number.NaN, 3]), { count: 2, average: 4 });
  assert.equal(summarise([0, 9]), null);
  assert.equal(summaryFromTotals(2, 40), null);
  assert.equal(summaryFromTotals(-1, 5), null);
});

test("a score is always written with one decimal, so a column of them lines up", () => {
  assert.equal(formatAverage(5), "5.0");
  assert.equal(formatAverage(4.7), "4.7");
  assert.equal(summaryLine({ count: 12, average: 4.8 }), "4.8 from 12 reviews");
});

// What a tile says where the score would be.

test("a pro with a visible review shows the score, once reviews are switched on", () => {
  const summary = { count: 3, average: 4.7 };
  assert.deepEqual(proofFor({ reviewsShown: true, summary, paidVisits: 9, regulars: 2 }), { kind: "rated", summary });
});

test("with reviews switched off the score never shows, whatever has been written", () => {
  const summary = { count: 3, average: 4.7 };
  assert.deepEqual(proofFor({ reviewsShown: false, summary, paidVisits: 9, regulars: 2 }), { kind: "none" });
});

test("a pro who has not worked through Fixture yet is new on Fixture, not unrated", () => {
  assert.deepEqual(proofFor({ reviewsShown: true, summary: null, paidVisits: 0, regulars: 0 }), { kind: "new" });
  assert.deepEqual(proofFor({ reviewsShown: false, summary: null, paidVisits: 0, regulars: 0 }), { kind: "new" });
});

test("a pro with regulars or paid visits and no review says nothing in the score's place", () => {
  assert.deepEqual(proofFor({ reviewsShown: true, summary: null, paidVisits: 4, regulars: 0 }), { kind: "none" });
  assert.deepEqual(proofFor({ reviewsShown: true, summary: null, paidVisits: 0, regulars: 1 }), { kind: "none" });
});

// The one email.

test("the household is asked as its second visit is paid for, and only then", () => {
  assert.equal(REVIEW_RULES.askAfterVisits, 2);
  assert.equal(askIsDue({ paidVisits: 1, hasReview: false }), false);
  assert.equal(askIsDue({ paidVisits: 2, hasReview: false }), true);
  assert.equal(askIsDue({ paidVisits: 3, hasReview: false }), false);
});

test("a household that has already reviewed is not asked", () => {
  assert.equal(askIsDue({ paidVisits: 2, hasReview: true }), false);
});

const ask = { introductionId: "intro1", householdName: "Edie Testwood", proName: "Agnieszka Nowak", serviceName: "Regular cleaning" };

test("the email asks once, offers no reward, and links to the review on the introduction", () => {
  const { subject, text } = reviewAskEmail({ ...ask, shown: true });
  assert.equal(subject, "How have your visits with Agnieszka been?");
  for (const s of ["Hello Edie,", "/introductions/intro1#review", "no reward", "the only time we ask", "first name and initial", "whatever the score"]) {
    assert.ok(text.includes(s), `missing ${s}`);
  }
  // Nothing that would make it an incentive or a nudge towards a good score.
  assert.doesNotMatch(text, /discount|voucher|credit|five stars|5 stars|!/i);
});

test("the email says who reads the review, and does not claim it is public while reviews are switched off", () => {
  assert.ok(reviewAskEmail({ ...ask, shown: true }).text.includes("Your review shows on Agnieszka's profile"));
  const off = reviewAskEmail({ ...ask, shown: false }).text;
  assert.ok(off.includes("not shown on profiles yet"));
  assert.ok(!off.includes("Your review shows on"));
});

// The schema the form and the action share.

test("a score and optional words parse; the words are trimmed", () => {
  const ok = ReviewSchema.safeParse({ introductionId: "intro1", rating: "5", text: "  On time, every week.  " });
  assert.ok(ok.success);
  assert.deepEqual(ok.data, { introductionId: "intro1", rating: 5, text: "On time, every week." });
  const bare = ReviewSchema.safeParse({ introductionId: "intro1", rating: "3" });
  assert.ok(bare.success);
  assert.equal(bare.data.text, "");
});

test("a score outside 1 to 5, a fraction or nothing ticked is refused with the same plain message", () => {
  for (const rating of ["", "0", "6", "4.5", "five", "-1"]) {
    const r = ReviewSchema.safeParse({ introductionId: "intro1", rating, text: "" });
    assert.equal(r.success, false, `accepted ${JSON.stringify(rating)}`);
    assert.equal(r.error?.issues[0]?.message, "Choose a score from 1 to 5");
  }
});

test("600 characters of text are allowed and 601 are not", () => {
  assert.ok(ReviewSchema.safeParse({ introductionId: "intro1", rating: "4", text: "a".repeat(600) }).success);
  const long = ReviewSchema.safeParse({ introductionId: "intro1", rating: "4", text: "a".repeat(601) });
  assert.equal(long.success, false);
  assert.equal(long.error?.issues[0]?.message, "600 characters at most");
});

test("hiding a review needs a reason; showing it again does not", () => {
  assert.equal(HideReviewSchema.safeParse({ reviewId: "r1", hide: "1", reason: "  " }).success, false);
  assert.ok(HideReviewSchema.safeParse({ reviewId: "r1", hide: "1", reason: "Gives the pro's home address" }).success);
  assert.ok(HideReviewSchema.safeParse({ reviewId: "r1", hide: "0", reason: "" }).success);
});
