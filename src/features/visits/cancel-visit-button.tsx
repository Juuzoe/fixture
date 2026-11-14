"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/button";
import { Dialog } from "@/components/dialog";
import { InlineError } from "@/components/feedback";
import { cancelVisitAction, type VisitActionState } from "./actions";

/** Cancelling can cost money, so it confirms, and the confirm says exactly what it costs and who gets it. */
export function CancelVisitButton({ visitId, when, label, consequence, confirmLabel }: { visitId: string; when: string; label: string; consequence: string; confirmLabel: string }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<VisitActionState, FormData>(cancelVisitAction, {});
  return (
    <>
      {/* A late cancellation costs money, and the label says how much before the button is pressed. */}
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        {label}
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title={`Cancel ${when}?`}>
        <p className="text-text-2">{consequence}</p>
        {state.error ? <InlineError what="The visit was not cancelled." why={state.error} /> : null}
        <form action={action} className="flex flex-wrap gap-3">
          <input type="hidden" name="visitId" value={visitId} />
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
