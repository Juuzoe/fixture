"use client";

import { useActionState } from "react";
import { Button } from "@/components/button";
import { InlineError } from "@/components/feedback";
import { ChoiceTile, Field, Textarea } from "@/components/field";
import { useFocusFirstError } from "@/components/use-focus-first-error";
import { saveReviewAction, type ReviewState } from "./actions";
import { RATINGS, RATING_WORDS, REVIEW_RULES } from "./rules";

/** The household's review of one pro: a score, and words if they have any. The same form writes it and changes it. */
export function ReviewForm({
  introductionId,
  proName,
  saved,
  shownNote,
}: {
  introductionId: string;
  /** The pro's first name. */
  proName: string;
  saved: { rating: number; text: string } | null;
  /** Who will read it, said under the text box: true whether reviews are shown yet or not. */
  shownNote: string;
}) {
  const [state, action, pending] = useActionState<ReviewState, FormData>(saveReviewAction, {});
  useFocusFirstError(state.fieldErrors);
  const rating = state.values?.rating ?? (saved ? String(saved.rating) : "");
  const text = state.values?.text ?? saved?.text ?? "";
  return (
    // Built again after a refused save, from what was sent: React resets a form after its action (cleaner-form.tsx).
    <form key={state.attempt ?? 0} action={action} className="flex flex-col gap-5" noValidate>
      <input type="hidden" name="introductionId" value={introductionId} />
      {state.error ? <InlineError what={state.error} /> : null}
      <fieldset className="flex flex-col gap-2">
        {/* A legend names its group only as the fieldset's own first child. */}
        <legend className="font-bold">How have the visits with {proName} been?</legend>
        <p className="text-xs text-muted">1 is poor, 5 is excellent.</p>
        <div className="grid grid-cols-5 gap-2">
          {RATINGS.map((n) => (
            <ChoiceTile
              key={n}
              type="radio"
              name="rating"
              value={String(n)}
              label={<span className="tnum">{n}</span>}
              // Five tiles across a phone leave no room for the word; it stays in the tile's name for a screen reader.
              detail={<span className="max-sm:sr-only">{RATING_WORDS[n]}</span>}
              defaultChecked={rating === String(n)}
              className="items-center text-center"
            />
          ))}
        </div>
        {state.fieldErrors?.rating ? (
          <p role="alert" className="text-xs font-bold text-danger">
            {state.fieldErrors.rating}
          </p>
        ) : null}
      </fieldset>
      <Field label="In your words" hint={`${shownNote} ${REVIEW_RULES.textMax} characters at most.`} optional error={state.fieldErrors?.text}>
        {(a) => <Textarea {...a} name="text" rows={4} maxLength={REVIEW_RULES.textMax} defaultValue={text} />}
      </Field>
      <div>
        <Button type="submit" loading={pending}>
          {saved ? "Save changes" : "Leave review"}
        </Button>
      </div>
    </form>
  );
}
