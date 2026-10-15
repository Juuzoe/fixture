"use client";

import { useActionState } from "react";
import { Button } from "@/components/button";
import { InlineError } from "@/components/feedback";
import { Field, Textarea } from "@/components/field";
import { respondToIntroduction, type RespondState } from "./actions";

export function RespondForm({ id, householdName }: { id: string; householdName: string }) {
  const [state, action, pending] = useActionState<RespondState, FormData>(respondToIntroduction, {});
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="id" value={id} />
      {state.error ? <InlineError what={state.error} /> : null}
      <Field label={`A line back to ${householdName}`} hint="Shown either way. If you decline, a reason helps them pick someone else." optional>
        {(a) => <Textarea {...a} name="note" maxLength={400} rows={3} />}
      </Field>
      <div className="flex flex-wrap gap-3">
        <Button type="submit" name="decision" value="accept" loading={pending}>
          Accept
        </Button>
        <Button type="submit" name="decision" value="decline" variant="secondary" loading={pending}>
          Decline
        </Button>
      </div>
      <p className="text-xs text-muted">Declining costs you nothing. Your profile stays exactly where it is.</p>
    </form>
  );
}
