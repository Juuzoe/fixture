"use client";

import { useActionState } from "react";
import { Button } from "@/components/button";
import { Field, Input } from "@/components/field";
import { setReviewHiddenAction, type HideReviewState } from "./actions";
import { REVIEW_RULES } from "./rules";

/** The admin's control on one review: hide it with a reason, or show it again. */
export function HideReviewForm({ reviewId, hidden, reviewer }: { reviewId: string; hidden: boolean; reviewer: string }) {
  const [state, action, pending] = useActionState<HideReviewState, FormData>(setReviewHiddenAction, {});
  if (hidden) {
    return (
      <form action={action} className="flex flex-col items-start gap-2">
        <input type="hidden" name="reviewId" value={reviewId} />
        <input type="hidden" name="hide" value="0" />
        {state.error ? (
          <p role="alert" className="text-xs font-bold text-danger">
            {state.error}
          </p>
        ) : null}
        <Button type="submit" variant="secondary" size="sm" loading={pending} aria-label={`Show ${reviewer}'s review again`}>
          Show again
        </Button>
      </form>
    );
  }
  return (
    <form action={action} className="flex flex-wrap items-end gap-3" noValidate>
      <input type="hidden" name="reviewId" value={reviewId} />
      <input type="hidden" name="hide" value="1" />
      <Field label="Reason for hiding" hint="Kept on the record and in the household's data download. Not shown on the site." error={state.error} className="min-w-64 flex-1">
        {(a) => <Input {...a} name="reason" maxLength={REVIEW_RULES.reasonMax} />}
      </Field>
      <Button type="submit" variant="secondary" size="sm" loading={pending} aria-label={`Hide ${reviewer}'s review`}>
        Hide
      </Button>
    </form>
  );
}
