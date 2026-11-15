import { formatDate } from "@/lib/dates";
import { shortName } from "@/lib/names";
import { serviceById } from "@/lib/services";
import type { Review } from "./queries";
import { GivenScore } from "./score";

/**
 * A pro's reviews as a household reads them. The reviewer is a first name and initial to everyone: a household is a
 * private person, and its full name is known only to the pro it booked and to Fixture.
 */
export function ReviewList({ reviews }: { reviews: Review[] }) {
  return (
    <ul className="flex flex-col divide-y divide-border rounded border border-border">
      {reviews.map((r) => (
        <li key={r.id} data-review-id={r.id} className="flex flex-col gap-2 px-4 py-3">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <GivenScore rating={r.rating} />
            <span className="text-xs text-text-2">
              {shortName(r.household_name)}, {serviceById(r.service).name.toLowerCase()}, {formatDate(r.created_at)}
            </span>
          </div>
          {r.body ? <p className="measure whitespace-pre-line wrap-anywhere">{r.body}</p> : null}
        </li>
      ))}
    </ul>
  );
}
