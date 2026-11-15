"use client";

import { useActionState, useId, useState } from "react";
import { Button } from "@/components/button";
import { Dialog } from "@/components/dialog";
import { InlineError } from "@/components/feedback";
import { Field, Textarea } from "@/components/field";
import { respondToIntroduction, type RespondState } from "./actions";

/**
 * The pro's answer to a request. Accept is one press. Decline cannot be taken back, and on a phone it sits a thumb's
 * width from Accept, so it asks once more and says what happens.
 */
export function RespondForm({ id, householdName }: { id: string; householdName: string }) {
  const [state, action, pending] = useActionState<RespondState, FormData>(respondToIntroduction, {});
  const [declining, setDeclining] = useState(false);
  const formId = useId();
  return (
    <>
      <form id={formId} action={action} className="flex flex-col gap-4" noValidate>
        <input type="hidden" name="id" value={id} />
        {state.error ? <InlineError what={state.error} /> : null}
        <Field label={`A line back to ${householdName}`} hint="Shown either way. If you decline, a reason helps them pick someone else." optional>
          {(a) => <Textarea {...a} name="note" maxLength={400} rows={3} />}
        </Field>
        <div className="flex flex-wrap gap-3">
          <Button type="submit" name="decision" value="accept" loading={pending}>
            Accept
          </Button>
          <Button variant="secondary" onClick={() => setDeclining(true)}>
            Decline
          </Button>
        </div>
        <p className="text-xs text-muted">Declining costs you nothing. Your profile stays exactly where it is.</p>
      </form>
      <Dialog open={declining} onClose={() => setDeclining(false)} title={`Decline ${householdName}'s request?`}>
        <p className="text-text-2">{householdName} is told now, with your line if you wrote one, and can ask someone else. It cannot be undone: to work with them after all, they would have to ask you again.</p>
        {/* Said here too: the form's own copy of it is behind this dialog. */}
        {state.error ? <InlineError what={state.error} /> : null}
        <div className="flex flex-wrap gap-3">
          {/* Outside the form on the page, so it names it: the note typed there goes with the answer. */}
          <Button type="submit" form={formId} name="decision" value="decline" variant="danger" loading={pending}>
            Decline the request
          </Button>
          <Button variant="secondary" onClick={() => setDeclining(false)} autoFocus>
            Keep it open
          </Button>
        </div>
      </Dialog>
    </>
  );
}
