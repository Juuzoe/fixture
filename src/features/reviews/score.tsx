import { IconStarFilled } from "@/components/icons";
import { cn } from "@/lib/cn";
import { formatAverage, RATING_WORDS, isRating, type ProProof, type RatingSummary } from "./rules";

/**
 * A pro's score: one star, the mean to one decimal, and how many reviews it is the mean of. One glyph beside a
 * number, never a row of five to fill in, so there is nothing to show empty.
 */
export function Score({ summary, className }: { summary: RatingSummary; className?: string }) {
  return (
    <span data-score={formatAverage(summary.average)} className={cn("tnum inline-flex items-center gap-1", className)}>
      <IconStarFilled size={16} className="shrink-0 text-accent-ink" aria-hidden />
      <span className="font-bold text-text">{formatAverage(summary.average)}</span>
      {/* Spaces on both sides, so it reads "4.8 out of 5 from 12 reviews" and not "5from". */}
      <span className="sr-only"> out of 5 </span>
      <span className="text-text-2">
        from {summary.count} {summary.count === 1 ? "review" : "reviews"}
      </span>
    </span>
  );
}

/** What stands where a score would on a tile and a profile: the score, or what is true without one. */
export function ProofLine({ proof, className }: { proof: ProProof; className?: string }) {
  if (proof.kind === "rated") return <Score summary={proof.summary} className={className} />;
  if (proof.kind === "new") return <span className={cn("text-text-2", className)}>New on Fixture</span>;
  return null;
}

/** One review's own score, with its word: "4 out of 5, very good". */
export function GivenScore({ rating, className }: { rating: number; className?: string }) {
  return (
    <span className={cn("tnum inline-flex items-center gap-1", className)}>
      <IconStarFilled size={16} className="shrink-0 text-accent-ink" aria-hidden />
      <span className="font-bold text-text">{rating} out of 5</span>
      {isRating(rating) ? <span className="text-text-2">{RATING_WORDS[rating]}</span> : null}
    </span>
  );
}
