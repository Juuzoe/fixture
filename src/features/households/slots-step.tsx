"use client";

import { useActionState } from "react";
import { Button } from "@/components/button";
import { useFocusFirstError } from "@/components/use-focus-first-error";
import { Field, Input } from "@/components/field";
import { SlotGrid } from "@/components/slot-grid";
import { parseSlotsParam, slotKey, type Slot } from "@/lib/slots";
import { saveSlots, type FormState } from "./actions";

/**
 * Find a pro's first step: the windows, and the postcode when the account has none yet. The list only ever shows
 * pros free in a window, so it asks for one before showing anybody. The rest of the home waits for Your details.
 */
export function SlotsStep({ serviceId, pros, district, saved = [] }: { serviceId: string; pros: string; district?: string; saved?: Slot[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveSlots, {});
  useFocusFirstError(state.fieldErrors);
  // Windows a Google sign-up already brought start ticked. A failed submit comes back with what was ticked, so the
  // grid is redrawn from that rather than emptied.
  const ticked = state.values?.slots !== undefined ? parseSlotsParam(state.values.slots) : saved;
  return (
    <form action={action} className="flex max-w-2xl flex-col gap-6" noValidate>
      <input type="hidden" name="service" value={serviceId} />
      {district ? null : (
        <Field label="Your postcode" hint="Pros are matched by district, the first half of it." error={state.fieldErrors?.postcode}>
          {(a) => <Input {...a} name="postcode" autoComplete="postal-code" autoCapitalize="characters" autoCorrect="off" spellCheck={false} className="w-40 font-mono uppercase" placeholder="B15 2TT" defaultValue={state.values?.postcode ?? ""} required />}
        </Field>
      )}
      <div className="flex flex-col gap-2">
        <SlotGrid
          key={ticked.map(slotKey).join()}
          selected={ticked}
          legend={district ? `When could someone come, in ${district}?` : "When could someone come?"}
          hint={`Tick every window you could do. The more you tick, the more ${pros} you see. Each booking is for one of them.`}
        />
        {state.fieldErrors?.slots ? (
          <p role="alert" className="text-xs font-bold text-danger">
            {state.fieldErrors.slots}
          </p>
        ) : null}
      </div>
      <div>
        <Button type="submit" loading={pending}>
          See who is free
        </Button>
      </div>
    </form>
  );
}
