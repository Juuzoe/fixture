"use client";

import { useActionState } from "react";
import { Button } from "@/components/button";
import { Field, Input } from "@/components/field";
import { formatDate } from "@/lib/dates";
import { addDays } from "@/lib/visits";
import { endBreak, takeBreak, type SmallFormState } from "./actions";

/** A holiday, or a full diary: no new requests until a date the pro picks. Accepted households and booked visits carry on. */
export function BreakForm({ awayUntil, today }: { awayUntil: string | null; today: string }) {
  const [state, action, pending] = useActionState<SmallFormState, FormData>(takeBreak, {});
  return (
    <section id="break" aria-labelledby="break-heading" className="flex scroll-mt-24 flex-col gap-4 rounded border border-border p-6">
      <div className="flex flex-col gap-1">
        <h2 id="break-heading" className="text-xl">
          {awayUntil ? `On a break until ${formatDate(awayUntil)}` : "Take a break"}
        </h2>
        <p className="measure text-text-2">
          {awayUntil
            ? "Households cannot send you new requests until it ends. Your regulars and the visits already booked carry on as normal."
            : "Going on holiday, or full for a while? Pick the last day and households cannot send you new requests until then. Your regulars and booked visits carry on."}
        </p>
      </div>
      <form action={action} className="flex flex-wrap items-end gap-3">
        <Field label={awayUntil ? "Change the last day" : "Last day of your break"} error={state.error}>
          {(a) => <Input {...a} type="date" name="away_until" min={today} max={addDays(today, 90)} defaultValue={awayUntil ?? ""} className="w-48" />}
        </Field>
        <Button type="submit" variant="secondary" loading={pending}>
          {awayUntil ? "Change the date" : "Start the break"}
        </Button>
      </form>
      {awayUntil ? (
        <form action={endBreak}>
          <Button type="submit" variant="outline" size="sm">
            End the break now
          </Button>
        </form>
      ) : null}
      {state.done ? (
        <p role="status" className="text-xs font-bold text-ok">
          {state.done}
        </p>
      ) : null}
    </section>
  );
}
