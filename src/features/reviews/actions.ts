"use server";

import { redirect } from "next/navigation";
import { requireAuth } from "@/server/auth/session";
import { allow } from "@/server/rate-limit";
import { getIntroduction } from "@/features/introductions/queries";
import { canReview, REFUSALS } from "./rules";
import { countPaidVisits, getReview, saveReview, setReviewHidden } from "./queries";
import { HideReviewSchema, ReviewSchema } from "./schema";

export type ReviewState = {
  error?: string;
  fieldErrors?: Partial<Record<"rating" | "text", string>>;
  /** What was sent, echoed back so a refused review keeps its score and its words. */
  values?: { rating: string; text: string };
  /** New on every refused save. The form is keyed on it, as the pro's profile form is (cleaner-form.tsx). */
  attempt?: number;
};

/**
 * A household leaves its review of an introduction's pro, or changes the one it left. The caller must be that
 * introduction's household, and one of its visits must have been paid for: the rule is canReview, in rules.ts.
 */
export async function saveReviewAction(_prev: ReviewState, formData: FormData): Promise<ReviewState> {
  const user = await requireAuth("household");
  const raw = {
    introductionId: String(formData.get("introductionId") ?? ""),
    rating: String(formData.get("rating") ?? ""),
    text: String(formData.get("text") ?? ""),
  };
  const refused = (state: ReviewState): ReviewState => ({ ...state, values: { rating: raw.rating, text: raw.text }, attempt: Date.now() });
  const parsed = ReviewSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: ReviewState["fieldErrors"] = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0];
      if (field === "rating" || field === "text") fieldErrors[field] ??= issue.message;
    }
    // An id that did not parse is not a field the household can correct.
    return refused(Object.keys(fieldErrors).length ? { fieldErrors } : { error: REFUSALS["not-yours"] });
  }
  // Counted before anything is looked up, so guessing at other people's introductions runs out as fast as editing does.
  if (!allow("review", user.id, 10, 60 * 60 * 1000)) return refused({ error: "That is a lot of changes in an hour. Try again later." });
  const intro = getIntroduction(parsed.data.introductionId);
  // An introduction that does not exist reads the same as someone else's: the answer says nothing about either.
  const verdict = canReview({
    viewerId: user.id,
    viewerRole: user.role,
    householdId: intro?.household_id ?? "",
    paidVisits: intro && intro.household_id === user.id ? countPaidVisits(intro.id) : 0,
  });
  if (!intro || !verdict.ok) return refused({ error: REFUSALS[verdict.ok ? "not-yours" : verdict.why] });
  saveReview(intro.id, parsed.data.rating, parsed.data.text);
  redirect(`/introductions/${intro.id}?reviewed=1#review`);
}

export type HideReviewState = { error?: string };

/** The admin hides a review with a reason, or shows it again. A hidden review is in no score, count or list. */
export async function setReviewHiddenAction(_prev: HideReviewState, formData: FormData): Promise<HideReviewState> {
  await requireAuth("admin");
  const parsed = HideReviewSchema.safeParse({
    reviewId: String(formData.get("reviewId") ?? ""),
    hide: String(formData.get("hide") ?? ""),
    reason: String(formData.get("reason") ?? ""),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "That form was incomplete." };
  const review = getReview(parsed.data.reviewId);
  if (!review) return { error: "That review does not exist any more." };
  const hide = parsed.data.hide === "1";
  setReviewHidden(review.id, hide, parsed.data.reason);
  redirect(`/admin/pros/${review.cleaner_id}?review=${hide ? "hidden" : "shown"}#reviews`);
}
