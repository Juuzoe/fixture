// Pure. No database, no framework: who may review, what a pro's score is, and what a tile says in its place.
// Imported by the form, the action, the pages and node:test alike.

export const REVIEW_RULES = {
  /** The longest a review's text may be. The same number in the form, the schema and the table's CHECK. */
  textMax: 600,
  /** The household is emailed once, after this many of the arrangement's visits were paid for. */
  askAfterVisits: 2,
  /** The longest reason the admin may give for hiding one. */
  reasonMax: 300,
} as const;

export const RATINGS = [1, 2, 3, 4, 5] as const;
export type Rating = (typeof RATINGS)[number];

/** The word beside each number on the form and on a review, so a score is never a number or a colour alone. */
export const RATING_WORDS: Record<Rating, string> = { 1: "Poor", 2: "Fair", 3: "Good", 4: "Very good", 5: "Excellent" };

export function isRating(n: unknown): n is Rating {
  return typeof n === "number" && (RATINGS as readonly number[]).includes(n);
}

export type ReviewRefusal = "not-yours" | "no-paid-visit";

export type Eligibility = { ok: true } | { ok: false; why: ReviewRefusal };

/**
 * The rule that makes a review verified: only the household of the introduction may write it, and only once one of
 * the introduction's visits was paid for (its hold captured, status "completed") with the introduction's own pro.
 * A visit another pro covered is not a visit with the pro being reviewed, so `paidVisits` leaves those out.
 */
export function canReview(input: { viewerId: string; viewerRole: string; householdId: string; paidVisits: number }): Eligibility {
  if (input.viewerRole !== "household" || input.viewerId !== input.householdId) return { ok: false, why: "not-yours" };
  if (input.paidVisits < 1) return { ok: false, why: "no-paid-visit" };
  return { ok: true };
}

export const REFUSALS: Record<ReviewRefusal, string> = {
  "not-yours": "That introduction is not yours to review.",
  "no-paid-visit": "You can review once a visit has happened and been paid for.",
};

export type RatingSummary = {
  count: number;
  /** One decimal place, 1.0 to 5.0. */
  average: number;
};

/**
 * A pro's score from their visible reviews: the mean to one decimal and how many it is the mean of.
 * Null with none, and callers show something true instead; there is no such thing as a score of zero.
 * Anything that is not a whole number from 1 to 5 is left out, so a bad row cannot move the figure.
 */
export function summarise(ratings: readonly number[]): RatingSummary | null {
  const valid = ratings.filter(isRating);
  return summaryFromTotals(
    valid.length,
    valid.reduce((a, b) => a + b, 0),
  );
}

/** The same figure from a count and a sum, which is how the database hands a whole list of pros over at once. */
export function summaryFromTotals(count: number, sum: number): RatingSummary | null {
  if (!Number.isInteger(count) || count < 1 || !Number.isFinite(sum)) return null;
  const mean = sum / count;
  if (mean < 1 || mean > 5) return null;
  return { count, average: Math.round(mean * 10) / 10 };
}

/** "4.8", "5.0": always one decimal, so a column of scores lines up. */
export function formatAverage(average: number): string {
  return average.toFixed(1);
}

/** "4.8 from 12 reviews", "5.0 from 1 review". */
export function summaryLine(s: RatingSummary): string {
  return `${formatAverage(s.average)} from ${s.count} ${s.count === 1 ? "review" : "reviews"}`;
}

/**
 * Whether the household is due its one email asking for a review: as the second visit is paid for, and nothing written
 * yet. Exactly the second, not "two or more": the outbox stops a repeat only for as long as it keeps the first email,
 * and a weekly arrangement outlives that.
 */
export function askIsDue(input: { paidVisits: number; hasReview: boolean }): boolean {
  return !input.hasReview && input.paidVisits === REVIEW_RULES.askAfterVisits;
}

export type ProProof =
  | { kind: "rated"; summary: RatingSummary }
  /** No paid visit and no regular household on Fixture yet. */
  | { kind: "new" }
  /** Has worked through Fixture, and there is no score to show. The tile's other true lines (regular households) stand. */
  | { kind: "none" };

/**
 * What stands where a score would: the score when reviews are shown and the pro has a visible one; "New on Fixture"
 * when they have not yet worked through it; otherwise nothing, and never an empty row of stars.
 */
export function proofFor(input: { reviewsShown: boolean; summary: RatingSummary | null; paidVisits: number; regulars: number }): ProProof {
  if (input.reviewsShown && input.summary) return { kind: "rated", summary: input.summary };
  if (input.paidVisits === 0 && input.regulars === 0) return { kind: "new" };
  return { kind: "none" };
}
