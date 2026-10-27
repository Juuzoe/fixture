"use client";

import { useActionState } from "react";
import { Button } from "@/components/button";
import { assignCoverAction, type VisitActionState } from "./actions";

export function AssignCoverForm({ visitId, cleanerId, name }: { visitId: string; cleanerId: string; name: string }) {
  const [state, action, pending] = useActionState<VisitActionState, FormData>(assignCoverAction, {});
  return (
    <form action={action} className="flex flex-col items-start gap-1">
      <input type="hidden" name="visitId" value={visitId} />
      <input type="hidden" name="cleanerId" value={cleanerId} />
      <Button type="submit" size="sm" loading={pending} aria-label={`Give this visit to ${name}`}>
        Give it to them
      </Button>
      {state.error ? (
        <p role="alert" className="text-xs font-bold text-danger">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
