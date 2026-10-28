"use client";

import { useActionState } from "react";
import { Button } from "@/components/button";
import { InlineError, Notice } from "@/components/feedback";
import { resendConfirmLink, type ConfirmLinkState } from "./actions";

/** Shown until the address is confirmed. Booking confirmations and visit notices go to it, so it has to be right. */
export function ConfirmEmailNotice({ email }: { email: string }) {
  const [state, action, pending] = useActionState<ConfirmLinkState>(resendConfirmLink, {});
  return (
    <Notice tone="warn" title="Confirm your email address.">
      <div className="flex flex-col gap-3">
        <p>
          We sent a link to <strong>{email}</strong>. Booking confirmations and visit notices go there, so open it to show the address is right.
        </p>
        {state.error ? <InlineError what={state.error} /> : null}
        {state.sent ? (
          <p className="font-bold">Sent. The new link works for 24 hours.</p>
        ) : (
          <form action={action}>
            <Button type="submit" variant="secondary" size="sm" loading={pending}>
              Send it again
            </Button>
          </form>
        )}
      </div>
    </Notice>
  );
}
