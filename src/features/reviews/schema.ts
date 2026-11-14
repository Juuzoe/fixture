// One schema for the review form and the action that saves it, so the two cannot drift.
// Relative imports with their extension, so node:test can load this file as it is.
import { z } from "zod";
import { REVIEW_RULES } from "./rules.ts";

const SCORE = "Choose a score from 1 to 5";

export const ReviewSchema = z.object({
  introductionId: z.string().min(1),
  // The form sends the ticked tile's value as text; nothing ticked arrives as "", which is 0 and so refused.
  rating: z.coerce.number({ message: SCORE }).int(SCORE).min(1, SCORE).max(5, SCORE),
  text: z.string().trim().max(REVIEW_RULES.textMax, `${REVIEW_RULES.textMax} characters at most`).default(""),
});

export type ReviewInput = z.infer<typeof ReviewSchema>;

/** The admin hiding a review, or showing it again. Hiding needs the reason; it is the record of why. */
export const HideReviewSchema = z
  .object({
    reviewId: z.string().min(1),
    hide: z.enum(["1", "0"]),
    reason: z.string().trim().max(REVIEW_RULES.reasonMax, `${REVIEW_RULES.reasonMax} characters at most`).default(""),
  })
  .refine((v) => v.hide === "0" || v.reason.length >= 3, { path: ["reason"], message: "Say why it is being hidden" });
