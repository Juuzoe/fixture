"use client";

import { useActionState } from "react";
import { Button } from "@/components/button";
import { Notice } from "@/components/feedback";
import { Field, Input } from "@/components/field";
import { useFocusFirstError } from "@/components/use-focus-first-error";
import { saveTax, type FormState } from "./actions";

export type TaxFormValues = {
  legal_name: string;
  date_of_birth: string;
  address_line: string;
  postcode: string;
  ni_number: string;
  utr: string;
  vat_number: string;
};

/** The details HMRC's platform reporting asks Fixture to hold for every pro. Kept apart from the public profile. */
export function TaxForm({ saved }: { saved: TaxFormValues | null }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveTax, {});
  useFocusFirstError(state.fieldErrors);
  const v = state.values ?? saved ?? ({} as Partial<TaxFormValues>);
  const e = state.fieldErrors ?? {};
  return (
    // Keyed on each attempt, as the profile form is, so what was typed comes back after the form resets.
    <form key={state.attempt ?? 0} action={action} className="flex max-w-3xl flex-col gap-6" noValidate>
      <div className="flex flex-col gap-1">
        <h2 className="text-xl">Your tax details</h2>
        <p className="measure text-text-2">
          The law now makes platforms like Fixture report each pro’s earnings to HMRC. We need these once. Households never see them, and you stay responsible for your own tax return.
        </p>
      </div>
      {state.saved ? <Notice tone="ok" title="Saved.">We only share these with HMRC.</Notice> : null}
      {!saved && !state.saved ? <Notice tone="warn" title="Not given yet.">Add these before your first booking so we can pay you out.</Notice> : null}
      <Field label="Full legal name" hint="As on your passport or driving licence." error={e.legal_name}>
        {(a) => <Input {...a} name="legal_name" autoComplete="name" defaultValue={v.legal_name ?? ""} />}
      </Field>
      <Field label="Date of birth" error={e.date_of_birth}>
        {(a) => <Input {...a} type="date" name="date_of_birth" autoComplete="bday" className="w-48" defaultValue={v.date_of_birth ?? ""} />}
      </Field>
      <Field label="Home address" hint="First line and town." error={e.address_line}>
        {(a) => <Input {...a} name="address_line" autoComplete="street-address" defaultValue={v.address_line ?? ""} />}
      </Field>
      <Field label="Postcode" error={e.postcode}>
        {(a) => <Input {...a} name="postcode" autoComplete="postal-code" className="w-40" defaultValue={v.postcode ?? ""} />}
      </Field>
      <Field label="National Insurance number" hint="Give this or your UTR, or both." optional error={e.ni_number}>
        {(a) => <Input {...a} name="ni_number" className="w-56 max-w-full font-mono uppercase" spellCheck={false} autoComplete="off" defaultValue={v.ni_number ?? ""} />}
      </Field>
      <Field label="Unique Taxpayer Reference (UTR)" hint="10 digits, from HMRC when you registered as self-employed." optional error={e.utr}>
        {(a) => <Input {...a} name="utr" inputMode="numeric" className="w-56 max-w-full font-mono" autoComplete="off" defaultValue={v.utr ?? ""} />}
      </Field>
      <Field label="VAT number" hint="Only if you are VAT-registered." optional error={e.vat_number}>
        {(a) => <Input {...a} name="vat_number" className="w-56 max-w-full font-mono uppercase" autoComplete="off" defaultValue={v.vat_number ?? ""} />}
      </Field>
      <div>
        <Button type="submit" loading={pending}>
          Save tax details
        </Button>
      </div>
    </form>
  );
}
