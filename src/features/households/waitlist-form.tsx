"use client";

import { useActionState } from "react";
import { Button } from "@/components/button";
import { InlineError, Notice } from "@/components/feedback";
import { Field, Input } from "@/components/field";
import { joinWaitlist, type FormState } from "./actions";

export function WaitlistForm({ postcode, email }: { postcode?: string; email?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(joinWaitlist, {});
  if (state.saved) {
    return (
      <Notice tone="ok" title={`Noted for ${state.values?.postcode}.`}>
        One email when a pro who covers it joins. Nothing else.
      </Notice>
    );
  }
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      {state.error ? <InlineError what={state.error} /> : null}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
        <Field label="Postcode" error={state.fieldErrors?.postcode}>
          {(a) => <Input {...a} name="postcode" autoComplete="postal-code" autoCapitalize="characters" autoCorrect="off" spellCheck={false} className="w-40 font-mono uppercase" defaultValue={state.values?.postcode ?? postcode ?? ""} placeholder="B45 9AA" />}
        </Field>
        <Field label="Email" error={state.fieldErrors?.email}>
          {(a) => <Input {...a} type="email" name="email" autoComplete="email" inputMode="email" className="w-64" defaultValue={state.values?.email ?? email ?? ""} />}
        </Field>
        <Button type="submit" variant="secondary" loading={pending}>
          Tell me when
        </Button>
      </div>
    </form>
  );
}
