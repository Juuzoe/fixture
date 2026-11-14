import "server-only";
import { serviceById } from "@/lib/services";
import { findUserById } from "@/server/auth/users";
import { reviewsArePublic } from "@/server/env";
import { reviewAskEmail } from "@/server/mail/notices";
import { sendEmail } from "@/server/mail/send";
import type { Visit } from "@/features/visits/queries";
import { countPaidVisits, getReviewForIntroduction } from "./queries";
import { askIsDue } from "./rules";

/**
 * Asks the household for a review as the arrangement's second visit is paid for: once, by the introduction as the
 * outbox ref, and not at all if it has already written one. Called after a capture; a failure is logged and never
 * undoes the payment that came before it.
 */
export async function emailReviewAsk(v: Visit | null): Promise<void> {
  try {
    // A visit another pro covered is not one with the pro the review would be about.
    if (!v || v.status !== "completed" || v.cleaner_id !== v.intro_cleaner_id) return;
    const due = askIsDue({ paidVisits: countPaidVisits(v.introduction_id), hasReview: Boolean(getReviewForIntroduction(v.introduction_id)) });
    if (!due) return;
    const to = findUserById(v.household_id)?.email;
    if (!to) return;
    const email = reviewAskEmail({
      introductionId: v.introduction_id,
      householdName: v.household_name,
      proName: v.cleaner_name,
      serviceName: serviceById(v.service).name,
      shown: reviewsArePublic,
    });
    await sendEmail(to, email, "review-ask", v.introduction_id);
  } catch (e) {
    console.error("[mail] review ask failed:", e);
  }
}
