"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/button";
import { useFocusFirstError } from "@/components/use-focus-first-error";
import { InlineError } from "@/components/feedback";
import { ChoiceTile, Field, Select, Textarea } from "@/components/field";
import { PriceSplit } from "@/components/price";
import { HOURS_OPTIONS, slotKey, slotLabel, type Frequency, type Slot } from "@/lib/slots";
import { askForIntroduction, type AskState } from "./actions";

/** The household picks the slot before anything else; windows the cleaner is not free for are marked, not hidden. */
export function AskForm({
  cleanerId,
  cleanerName,
  ratePence,
  householdSlots,
  cleanerAvailability,
  defaultHours,
  defaultFrequency,
}: {
  cleanerId: string;
  cleanerName: string;
  ratePence: number;
  householdSlots: Slot[];
  cleanerAvailability: Slot[];
  defaultHours: number;
  defaultFrequency: Frequency;
}) {
  const [state, action, pending] = useActionState<AskState, FormData>(askForIntroduction, {});
  useFocusFirstError(state.fieldErrors);
  const free = new Set(cleanerAvailability.map(slotKey));
  const options = householdSlots.map((s) => ({ s, key: slotKey(s), free: free.has(slotKey(s)) }));
  const firstFree = options.find((o) => o.free)?.key ?? "";
  const [hours, setHours] = useState<number>(Number(state.values?.hours) || defaultHours);
  const [frequency, setFrequency] = useState<Frequency>((state.values?.frequency as Frequency) || defaultFrequency);
  return (
    <form action={action} className="flex flex-col gap-6" noValidate>
      <input type="hidden" name="cleanerId" value={cleanerId} />
      {state.error ? <InlineError what={state.error} /> : null}

      <fieldset className="flex flex-col gap-2">
        <legend className="font-bold">Which slot?</legend>
        <p className="text-xs text-muted">Your windows from Your home. Greyed ones are when {cleanerName} is not free.</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {options.map((o) => (
            <ChoiceTile
              key={o.key}
              type="radio"
              name="slot"
              value={o.key}
              label={slotLabel(o.s)}
              detail={o.free ? "Free" : `${cleanerName} is not free then`}
              defaultChecked={(state.values?.slot ?? firstFree) === o.key}
              disabled={!o.free}
            />
          ))}
        </div>
        {state.fieldErrors?.slot ? <p role="alert" className="text-xs font-bold text-danger">{state.fieldErrors.slot}</p> : null}
      </fieldset>

      <div className="grid gap-6 sm:grid-cols-2">
        <Field label="Hours per visit" error={state.fieldErrors?.hours}>
          {(a) => (
            <Select {...a} name="hours" value={String(hours)} onChange={(e) => setHours(Number(e.target.value))} className="w-40">
              {HOURS_OPTIONS.map((h) => (
                <option key={h} value={h}>
                  {h} hours
                </option>
              ))}
            </Select>
          )}
        </Field>
        <fieldset className="flex flex-col gap-2">
          <legend className="font-bold">How often</legend>
          <div className="grid grid-cols-2 gap-2">
            <ChoiceTile type="radio" name="frequency" value="weekly" label="Every week" checked={frequency === "weekly"} onChange={() => setFrequency("weekly")} />
            <ChoiceTile type="radio" name="frequency" value="fortnightly" label="Every two weeks" checked={frequency === "fortnightly"} onChange={() => setFrequency("fortnightly")} />
          </div>
        </fieldset>
      </div>

      <PriceSplit ratePence={ratePence} hours={hours} frequency={frequency} />

      <Field label="A note for them" hint="Pets, parking, what matters most to you. They see this with the request. Ctrl+Enter sends." optional error={state.fieldErrors?.note}>
        {(a) => (
          <Textarea
            {...a}
            name="note"
            maxLength={400}
            rows={3}
            defaultValue={state.values?.note ?? ""}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) e.currentTarget.form?.requestSubmit();
            }}
          />
        )}
      </Field>

      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" loading={pending}>
          Ask for an introduction
        </Button>
        <span className="text-xs text-muted">{cleanerName} answers within two days. Nothing is paid until a clean happens.</span>
      </div>
    </form>
  );
}
