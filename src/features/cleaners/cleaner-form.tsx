"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/button";
import { useFocusFirstError } from "@/components/use-focus-first-error";
import { DistrictPicker } from "@/components/district-picker";
import { Notice } from "@/components/feedback";
import { ChoiceTile, Field, Input, Select, Textarea } from "@/components/field";
import { SlotGrid } from "@/components/slot-grid";
import { FEE_PENCE_PER_HOUR, RATE_MAX_PENCE, RATE_MIN_PENCE, RATE_STEP_PENCE } from "@/lib/brand";
import { isLaunchDistrict, LAUNCH_DISTRICTS } from "@/lib/districts";
import { formatPence, pricePerHourPence } from "@/lib/money";
import { saveCleaner, type FormState } from "./actions";
import type { CleanerProfile } from "./queries";

const RATES: number[] = [];
for (let p = RATE_MIN_PENCE; p <= RATE_MAX_PENCE; p += RATE_STEP_PENCE) RATES.push(p);

export function CleanerForm({ profile }: { profile: CleanerProfile }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveCleaner, {});
  useFocusFirstError(state.fieldErrors);
  const v = state.values ?? {};
  const [rate, setRate] = useState<number>(Number(v.rate_pence) || profile.rate_pence);
  const otherDefault = v.districts_other ?? profile.districts.filter((d) => !isLaunchDistrict(d)).join(", ");
  return (
    <form action={action} className="flex max-w-3xl flex-col gap-10" noValidate>
      {state.saved ? <Notice tone="ok" title="Saved.">Households see these details once you are approved.</Notice> : null}
      <p className="text-xs text-muted">Every field is needed unless it says optional.</p>

      <section className="flex flex-col gap-6">
        <h2 className="text-xl">About you</h2>
        <Field label="One line households read first" hint="What you are like to have in the house. 80 characters." error={state.fieldErrors?.headline}>
          {(a) => <Input {...a} name="headline" maxLength={80} defaultValue={v.headline ?? profile.headline} placeholder="Thorough, quiet, and I always do the skirting boards." />}
        </Field>
        <Field label="More about you" hint="Experience, what you like doing, anything a household should know." optional error={state.fieldErrors?.bio}>
          {(a) => <Textarea {...a} name="bio" maxLength={600} rows={5} defaultValue={v.bio ?? profile.bio} />}
        </Field>
        <Field label="Years cleaning homes" error={state.fieldErrors?.years_experience}>
          {(a) => <Input {...a} type="number" name="years_experience" inputMode="numeric" min={0} max={40} className="w-24" defaultValue={v.years_experience ?? String(profile.years_experience)} />}
        </Field>
      </section>

      <section className="flex flex-col gap-6">
        <h2 className="text-xl">Your rate</h2>
        <div className="grid gap-6 sm:grid-cols-[auto_1fr] sm:items-start">
          <Field label="What you charge an hour" hint={`Anywhere from ${formatPence(RATE_MIN_PENCE)} to ${formatPence(RATE_MAX_PENCE)}. You set it, you can change it.`} error={state.fieldErrors?.rate_pence}>
            {(a) => (
              <Select {...a} name="rate_pence" value={String(rate)} onChange={(e) => setRate(Number(e.target.value))} className="w-40">
                {RATES.map((p) => (
                  <option key={p} value={p}>
                    {formatPence(p)}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <div className="rounded border border-border bg-surface-2 p-4 tnum" aria-live="polite">
            <p className="text-text-2">A household pays</p>
            <p className="font-display text-2xl font-bold">{formatPence(pricePerHourPence(rate))} an hour</p>
            <p className="text-text-2">
              <strong className="text-text">{formatPence(rate)}</strong> is yours. {formatPence(FEE_PENCE_PER_HOUR)} is {"Fixture’s"}, fixed, whatever you charge.
            </p>
            <p className="mt-2 text-xs text-muted">Your regulars stay yours. If a household leaves Fixture with you, nothing is owed.</p>
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-6">
        <h2 className="text-xl">Where you work</h2>
        <Field label="Your own district" hint="Where you live. Households there see you first." error={state.fieldErrors?.home_district}>
          {(a) => (
            <Select {...a} name="home_district" defaultValue={v.home_district ?? profile.home_district} className="w-72">
              <option value="">Choose a district</option>
              {LAUNCH_DISTRICTS.map((d) => (
                <option key={d.code} value={d.code}>
                  {d.code} {d.name}
                </option>
              ))}
              <option value="OTHER">Somewhere else (type it below)</option>
            </Select>
          )}
        </Field>
        <DistrictPicker selected={profile.districts} otherDefault={otherDefault} error={state.fieldErrors?.districts ?? state.fieldErrors?.districts_other} />
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-xl">When you are free</h2>
        <SlotGrid selected={profile.availability} legend="Windows you could take a regular slot in" hint="Tick what is genuinely free now. You can decline any request without penalty, but a clean grid saves everyone’s time." />
        {state.fieldErrors?.availability ? <p role="alert" className="text-xs font-bold text-danger">{state.fieldErrors.availability}</p> : null}
      </section>

      <section className="flex flex-col gap-6">
        <h2 className="text-xl">Documents</h2>
        <p className="measure text-text-2">
          We look at the originals in person before approving you. A Basic DBS is £20 on gov.uk and comes in about two weeks. Public liability cover for a sole trader starts at about £6 a month.
        </p>
        <div className="grid gap-6 sm:grid-cols-2">
          <fieldset className="flex flex-col gap-2">
            <legend className="font-bold">Basic DBS certificate</legend>
            <div className="grid gap-2">
              <ChoiceTile type="radio" name="dbs_status" value="held" label="I have one" defaultChecked={(v.dbs_status ?? profile.dbs_status) === "held"} />
              <ChoiceTile type="radio" name="dbs_status" value="applied" label="Applied, waiting" defaultChecked={(v.dbs_status ?? profile.dbs_status) === "applied"} />
              <ChoiceTile type="radio" name="dbs_status" value="none" label="Not yet" defaultChecked={(v.dbs_status ?? profile.dbs_status) === "none"} />
            </div>
          </fieldset>
          <Field label="DBS issue date" optional error={state.fieldErrors?.dbs_issued_on}>
            {(a) => <Input {...a} type="date" name="dbs_issued_on" className="w-48" defaultValue={v.dbs_issued_on ?? profile.dbs_issued_on ?? ""} />}
          </Field>
          <fieldset className="flex flex-col gap-2">
            <legend className="font-bold">Public liability insurance</legend>
            <div className="grid gap-2">
              <ChoiceTile type="radio" name="insurance_status" value="held" label="I have it" defaultChecked={(v.insurance_status ?? profile.insurance_status) === "held"} />
              <ChoiceTile type="radio" name="insurance_status" value="none" label="Not yet" defaultChecked={(v.insurance_status ?? profile.insurance_status) === "none"} />
            </div>
          </fieldset>
          <Field label="Insurance expiry" optional error={state.fieldErrors?.insurance_expires_on}>
            {(a) => <Input {...a} type="date" name="insurance_expires_on" className="w-48" defaultValue={v.insurance_expires_on ?? profile.insurance_expires_on ?? ""} />}
          </Field>
        </div>
      </section>

      <div>
        <Button type="submit" loading={pending}>
          Save changes
        </Button>
      </div>
    </form>
  );
}
