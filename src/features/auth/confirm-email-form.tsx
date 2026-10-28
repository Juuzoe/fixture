"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/button";
import { InlineError } from "@/components/feedback";
import { confirmEmail, type AuthState } from "./actions";

/** A click, not the page load, spends the link: mail scanners that open links must not use it up. */
export function ConfirmEmailForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(confirmEmail, {});
  return (
    <form action={action} className="flex flex-col gap-5">
      <input type="hidden" name="token" value={token} />
      {state.error ? <InlineError what={state.error} action={<Link href="/home">Send a new one from your home page</Link>} /> : null}
      <div>
        <Button type="submit" loading={pending}>
          Confirm my email
        </Button>
      </div>
    </form>
  );
}
