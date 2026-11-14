import Link from "next/link";
import type { ReactNode } from "react";
import { Status } from "@/components/status";
import { BRAND } from "@/lib/brand";
import { formatDate } from "@/lib/dates";
import { shortName } from "@/lib/names";
import type { Review } from "./queries";
import { ReviewForm } from "./review-form";
import { GivenScore } from "./score";

function first(name: string): string {
  return name.split(" ")[0] || name;
}

/** Where a review stands, in the three channels a status always has: tone, glyph and word. */
export function ReviewStatus({ hidden, shown, shownWord = "Shown" }: { hidden: boolean; shown: boolean; shownWord?: string }) {
  if (hidden) return <Status kind="withdrawn" word="Hidden by Fixture" />;
  return shown ? <Status kind="confirmed" word={shownWord} /> : <Status kind="scheduled" word="Not shown yet" />;
}

/**
 * The review on an introduction, for whoever is looking. The household is asked for one once a visit is paid for, and
 * changes it here afterwards. The pro reads it only when it is public; the admin always, with the way to hide it.
 */
export function ReviewPanel({
  viewer,
  viewerName,
  introductionId,
  proId,
  proName,
  householdName,
  review,
  mayReview,
  shown,
  saved,
}: {
  viewer: "household" | "pro" | "admin";
  /** The signed-in person's own name: a household is told how its name will appear. */
  viewerName: string;
  introductionId: string;
  proId: string;
  proName: string;
  householdName: string;
  review: Review | null;
  /** canReview, already decided by the page for this viewer. */
  mayReview: boolean;
  /** Whether reviews are shown to other people yet (REVIEWS_PUBLIC). */
  shown: boolean;
  /** What to say when a save has just come back here: shown above the form, where the page has scrolled to. */
  saved?: ReactNode;
}) {
  const pro = first(proName);
  if (viewer === "household") {
    if (!mayReview) return null;
    const hidden = Boolean(review?.hidden);
    return (
      <section id="review" aria-labelledby="review-heading" className="flex scroll-mt-24 flex-col gap-5 rounded border border-border p-6">
        {saved}
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-3">
            <h2 id="review-heading" className="text-xl">
              {review ? `Your review of ${pro}` : `Review ${pro}`}
            </h2>
            {review ? <ReviewStatus hidden={hidden} shown={shown} shownWord={`On ${pro}'s profile`} /> : null}
          </div>
          <p className="measure text-text-2">
            {hidden
              ? `Fixture has hidden this review, so it is not shown and not counted in ${pro}'s score. If you think that is wrong, write to ${BRAND.supportEmail}.`
              : review
                ? `Left on ${formatDate(review.created_at)}. Change it whenever your view changes.`
                : `A visit with ${pro} has been paid for, so you can say how it has gone. Only households ${pro} has visited can, and there is no reward for it: a low score is as useful as a high one.`}
          </p>
        </div>
        <ReviewForm
          introductionId={introductionId}
          proName={pro}
          saved={review ? { rating: review.rating, text: review.body } : null}
          // The short name ends in a full stop of its own, so it never ends one of these sentences.
          shownNote={
            hidden
              ? "Not shown to anyone else while it is hidden."
              : shown
                ? `Your name appears as ${shortName(viewerName)} on ${pro}'s profile, beside the review.`
                : `Read by Fixture. Reviews are not shown on profiles yet; when they are, your name appears as ${shortName(viewerName)} beside it.`
          }
        />
      </section>
    );
  }
  if (!review) return null;
  if (viewer === "pro" && (review.hidden || !shown)) return null;
  return (
    <section id="review" aria-labelledby="review-heading" className="flex scroll-mt-24 flex-col gap-3 rounded border border-border p-6">
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="review-heading" className="text-xl">
          {first(householdName)}'s review
        </h2>
        {viewer === "admin" ? <ReviewStatus hidden={Boolean(review.hidden)} shown={shown} /> : null}
      </div>
      <GivenScore rating={review.rating} />
      {review.body ? <p className="measure whitespace-pre-line wrap-anywhere">{review.body}</p> : null}
      <p className="text-xs text-muted">
        {viewer === "pro" ? (
          `Left on ${formatDate(review.created_at)}. Their name appears as ${shortName(householdName)} beside it on your profile.`
        ) : (
          <>
            Left on {formatDate(review.created_at)}. <Link href={`/admin/pros/${proId}#reviews`}>Hide or show it on {pro}'s page</Link>.
          </>
        )}
      </p>
    </section>
  );
}
