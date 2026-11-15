"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/button";
import { useFocusFirstError } from "@/components/use-focus-first-error";
import { Field, Input } from "@/components/field";
import { InlineError } from "@/components/feedback";
import { signIn, type AuthState } from "./actions";

export function SignInForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(signIn, {});
  useFocusFirstError(state.fieldErrors);
  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      <input type="hidden" name="next" value={state.values?.next ?? next ?? ""} />
      {state.error ? <InlineError what={state.error} why={state.why} /> : null}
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
        <Link href="/forgot-password" className="inline-flex min-h-11 items-center">
          Forgotten your password?
        </Link>
      </p>
    </form>
  );
}
