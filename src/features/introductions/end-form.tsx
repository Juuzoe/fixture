"use client";

import { useState } from "react";
import { Button } from "@/components/button";
import { Dialog } from "@/components/dialog";
import { endIntroduction } from "./actions";

/** Ending is not reversible, so it confirms, and the confirm names the consequence. */
export function EndForm({ id, otherName, slot, warning }: { id: string; otherName: string; slot: string; warning?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        End this introduction
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title={`End the ${slot} slot with ${otherName}?`}>
        <p className="text-text-2">It stops from next visit. {otherName} is told. You can ask for a new introduction any time.</p>
        {warning ? <p className="font-bold">{warning}</p> : null}
        <form action={endIntroduction} className="flex gap-3">
          <input type="hidden" name="id" value={id} />
          <Button type="submit" variant="danger">
            End introduction
          </Button>
          <Button variant="secondary" onClick={() => setOpen(false)} autoFocus>
            Keep it
          </Button>
        </form>
      </Dialog>
    </>
  );
}
