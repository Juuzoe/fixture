"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/button";
import { Field, Input } from "@/components/field";
import { InlineError, Notice } from "@/components/feedback";
import { useFocusFirstError } from "@/components/use-focus-first-error";
import { requestPasswordReset, resetPassword, type AuthState, type ForgotState } from "./actions";

export function ForgotForm() {
  const [state, action, pending] = useActionState<ForgotState, FormData>(requestPasswordReset, {});
  useFocusFirstError(state.fieldErrors);
  if (state.sent) {
    return (
      <Notice tone="ok" title="Check your email.">
        If there is an account for {state.values?.email}, a link to choose a new password is on its way. It works for one hour.
      </Notice>
    );
  }
  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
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

export function ResetForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(resetPassword, {});
  useFocusFirstError(state.fieldErrors);
  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      <input type="hidden" name="token" value={token} />
      {state.error ? <InlineError what={state.error} action={<Link href="/forgot-password">Ask for a new link</Link>} /> : null}
      <Field label="New password" hint="8 characters minimum." error={state.fieldErrors?.password}>
        {(aria) => <Input {...aria} type="password" name="password" autoComplete="new-password" required autoFocus />}
      </Field>
      <Field label="New password again" error={state.fieldErrors?.confirm}>
        {(aria) => <Input {...aria} type="password" name="confirm" autoComplete="new-password" required />}
      </Field>
      <Button type="submit" loading={pending}>
        Save the new password
      </Button>
    </form>
  );
}
