"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/button";
import { Field, Input } from "@/components/field";
import { InlineError } from "@/components/feedback";
import { useFocusFirstError } from "@/components/use-focus-first-error";
import { resetPassword, type AuthState } from "./actions";

export function ResetForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(resetPassword, {});
  useFocusFirstError(state.fieldErrors);
  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      <input type="hidden" name="token" value={token} />
      {state.error ? <InlineError what={state.error} action={<Link href="/forgot-password">Ask for a new link</Link>} /> : null}
      <Field label="New password" hint="8 characters minimum. You will be signed out everywhere else." error={state.fieldErrors?.password}>
        {(aria) => <Input {...aria} type="password" name="password" autoComplete="new-password" required autoFocus />}
      </Field>
      <div>
        <Button type="submit" loading={pending}>
          Set the new password
        </Button>
      </div>
    </form>
  );
}
