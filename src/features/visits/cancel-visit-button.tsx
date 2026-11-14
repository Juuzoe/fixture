"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/button";
import { Dialog } from "@/components/dialog";
import { InlineError } from "@/components/feedback";
import { cancelVisitAction, type VisitActionState } from "./actions";

/** Cancelling can cost money, so it confirms, and the confirm says exactly what it costs and who gets it. */
export function CancelVisitButton({
  visitId,
  when,
  label,
  consequence,
  confirmLabel,
  chargePence,
}: {
  visitId: string;
  when: string;
  label: string;
  consequence: string;
  confirmLabel: string;
  /** What the confirm above says this costs. Sent with the form, so the server never takes more than was agreed to. */
  chargePence: number;
}) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<VisitActionState, FormData>(cancelVisitAction, {});
  return (
    <>
      {/* A late cancellation costs money, and the label says how much before the button is pressed. */}
      <Button variant="outline" size="sm" className="max-md:min-h-11" aria-label={`${label}, ${when}`} onClick={() => setOpen(true)}>
        {label}
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title={`Cancel ${when}?`}>
        <p className="text-text-2">{consequence}</p>
        {state.error ? <InlineError what="The visit was not cancelled." why={state.error} /> : null}
        <form action={action} className="flex flex-wrap gap-3">
          <input type="hidden" name="visitId" value={visitId} />
          <input type="hidden" name="agreedPence" value={chargePence} />
          <Button type="submit" variant="danger" loading={pending}>
            {confirmLabel}
          </Button>
          <Button variant="secondary" onClick={() => setOpen(false)} autoFocus>
            Keep it
          </Button>
        </form>
      </Dialog>
    </>
  );
}
