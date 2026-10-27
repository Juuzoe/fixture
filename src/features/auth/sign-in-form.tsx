"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/button";
import { useFocusFirstError } from "@/components/use-focus-first-error";
import { Field, Input } from "@/components/field";
import { InlineError, Notice } from "@/components/feedback";
import { signIn, type AuthState } from "./actions";

export function SignInForm({ next, justReset }: { next?: string; justReset?: boolean }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(signIn, {});
  useFocusFirstError(state.fieldErrors);
  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      <input type="hidden" name="next" value={state.values?.next ?? next ?? ""} />
      {justReset ? <Notice tone="ok" title="Password changed.">Sign in with the new one.</Notice> : null}
      {state.error ? <InlineError what={state.error} why="Check both and try again. Passwords are case-sensitive." /> : null}
      <Field label="Email" error={state.fieldErrors?.email}>
        {(aria) => <Input {...aria} type="email" name="email" autoComplete="email" inputMode="email" required autoFocus defaultValue={state.values?.email ?? ""} />}
      </Field>
      <Field label="Password" error={state.fieldErrors?.password}>
        {(aria) => <Input {...aria} type="password" name="password" autoComplete="current-password" required />}
      </Field>
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" loading={pending}>
          Sign in
        </Button>
        <Link href="/sign-up">Create an account</Link>
      </div>
      <p className="text-xs text-muted">
        <Link href="/forgot-password">Forgotten your password?</Link>
      </p>
    </form>
  );
}
