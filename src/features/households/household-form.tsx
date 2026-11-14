"use client";

import { useActionState } from "react";
import { Button } from "@/components/button";
import { useFocusFirstError } from "@/components/use-focus-first-error";
import { Notice } from "@/components/feedback";
import { ChoiceTile, Field, Input, Select, Textarea } from "@/components/field";
import { SlotGrid } from "@/components/slot-grid";
import { HOURS_OPTIONS, parseSlotsParam, type Slot } from "@/lib/slots";
import { saveHousehold, type FormState } from "./actions";
import type { HouseholdProfile } from "./queries";

export function HouseholdForm({ profile, next }: { profile: HouseholdProfile | null; next?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveHousehold, {});
  useFocusFirstError(state.fieldErrors);
  const v = state.values ?? {};
  // After a save, good or refused, the form shows what was submitted, windows included, and is built again (keyed on
  // the attempt) so React's reset after the action has nothing to put back.
  const slots: Slot[] = v.slots !== undefined ? parseSlotsParam(v.slots) : (profile?.slots ?? []);
  return (
    <form key={state.attempt ?? 0} action={action} className="flex max-w-2xl flex-col gap-8" noValidate>
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <p className="text-xs text-muted">Every field is needed unless it says optional.</p>

      <div className="grid gap-6 sm:grid-cols-2">
        <Field label="Postcode" hint="Pros are matched by district, the first half of it." error={state.fieldErrors?.postcode}>
          {(a) => <Input {...a} name="postcode" autoComplete="postal-code" autoCapitalize="characters" autoCorrect="off" spellCheck={false} className="w-40 font-mono uppercase" defaultValue={v.postcode ?? profile?.postcode ?? ""} required />}
        </Field>
        <Field label="First line of address" hint="Shown to your pro only once an introduction is accepted." optional error={state.fieldErrors?.address_line}>
          {(a) => <Input {...a} name="address_line" autoComplete="address-line1" defaultValue={v.address_line ?? profile?.address_line ?? ""} />}
        </Field>
        <Field label="Bedrooms" error={state.fieldErrors?.bedrooms}>
          {(a) => (
            <Select key={v.bedrooms ?? "saved"} {...a} name="bedrooms" defaultValue={v.bedrooms ?? String(profile?.bedrooms ?? 2)} className="w-32">
              {[0, 1, 2, 3, 4, 5, 6, 7].map((n) => (
                <option key={n} value={n}>
                  {n === 0 ? "Studio" : n}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Bathrooms" error={state.fieldErrors?.bathrooms}>
          {(a) => (
            <Select key={v.bathrooms ?? "saved"} {...a} name="bathrooms" defaultValue={v.bathrooms ?? String(profile?.bathrooms ?? 1)} className="w-32">
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Hours per clean" hint="A two-bed with one bathroom is usually 2.5 hours. Other jobs start at their usual length." error={state.fieldErrors?.hours}>
          {(a) => (
            <Select {...a} name="hours" defaultValue={v.hours ?? String(profile?.hours ?? 2.5)} className="w-40">
              {HOURS_OPTIONS.map((h) => (
                <option key={h} value={h}>
                  {h} hours
                </option>
              ))}
            </Select>
          )}
        </Field>
        <fieldset className="flex flex-col gap-2">
          <legend className="font-bold">How often you want a clean</legend>
          <div className="grid grid-cols-2 gap-3">
            <ChoiceTile type="radio" name="frequency" value="weekly" label="Every week" defaultChecked={(v.frequency ?? profile?.frequency ?? "weekly") === "weekly"} />
            <ChoiceTile type="radio" name="frequency" value="fortnightly" label="Every two weeks" defaultChecked={(v.frequency ?? profile?.frequency) === "fortnightly"} />
          </div>
          {state.fieldErrors?.frequency ? <p role="alert" className="text-xs font-bold text-danger">{state.fieldErrors.frequency}</p> : null}
        </fieldset>
      </div>

      <div className="flex flex-col gap-2">
        <SlotGrid selected={slots} legend="When could someone come?" hint="Tick every window you could do. The more you tick, the more pros you see. One fixed slot is agreed at the introduction." />
        {state.fieldErrors?.slots ? <p role="alert" className="text-xs font-bold text-danger">{state.fieldErrors.slots}</p> : null}
      </div>

      <Field label="Anything your pro should know" hint="Pets, parking, products you prefer, a room to skip. Your pro sees this once they accept." optional error={state.fieldErrors?.notes}>
        {(a) => <Textarea {...a} name="notes" maxLength={500} defaultValue={v.notes ?? profile?.notes ?? ""} />}
      </Field>

      {/* Beside the button that was pressed: at the top of the form it was off the screen. */}
      {state.saved ? <Notice tone="ok" title="Saved.">Find a pro now shows who is free in these windows.</Notice> : null}
      <div>
        <Button type="submit" loading={pending}>
          Save changes
        </Button>
      </div>
    </form>
  );
}
