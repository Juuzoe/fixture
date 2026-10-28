"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/button";
import { Field, Input } from "@/components/field";
import { InlineError, Notice } from "@/components/feedback";
import { useFocusFirstError } from "@/components/use-focus-first-error";
import { requestPasswordReset, type ForgotState } from "./actions";

export function ForgotForm() {
  const [state, action, pending] = useActionState<ForgotState, FormData>(requestPasswordReset, {});
  useFocusFirstError(state.fieldErrors);
  if (state.sent) {
    return (
      <div className="flex flex-col gap-5">
        <Notice tone="ok" title="Check your email.">
          If {state.values?.email} has an account, a link to choose a new password is on its way. It works once, for an hour.
        </Notice>
        <Link href="/sign-in">Back to sign in</Link>
      </div>
    );
  }
  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      {state.error ? <InlineError what={state.error} why={state.why} /> : null}
      <Field label="Email" error={state.fieldErrors?.email}>
        {(aria) => <Input {...aria} type="email" name="email" autoComplete="email" inputMode="email" required autoFocus defaultValue={state.values?.email ?? ""} />}
      </Field>
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" loading={pending}>
          Send the link
        </Button>
        <Link href="/sign-in">Back to sign in</Link>
      </div>
    </form>
  );
}
