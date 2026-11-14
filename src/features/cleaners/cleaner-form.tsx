"use client";

import { useActionState } from "react";
import { Button } from "@/components/button";
import { useFocusFirstError } from "@/components/use-focus-first-error";
import { DistrictPicker } from "@/components/district-picker";
import { ChoiceTile, Field, Input, Select, Textarea } from "@/components/field";
import { SlotGrid } from "@/components/slot-grid";
import { isLaunchDistrict, LAUNCH_DISTRICTS } from "@/lib/districts";
import { parseSlotsParam } from "@/lib/slots";
import { saveCleaner, type FormState } from "./actions";
import { ServicesPicker } from "./services-picker";
import type { CleanerProfile } from "./queries";

/** The form's five parts, in order: the links above the form jump to each. */
const PARTS = [
  { id: "about", label: "About you" },
  { id: "services", label: "Services and rates" },
  { id: "where", label: "Where you work" },
  { id: "when", label: "When you are free" },
  { id: "documents", label: "Documents" },
] as const;

export function CleanerForm({ profile }: { profile: CleanerProfile }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveCleaner, {});
  useFocusFirstError(state.fieldErrors);
  const v = state.values ?? {};
  const otherDefault = v.districts_other ?? profile.districts.filter((d) => !isLaunchDistrict(d)).join(", ");
  // After a failed save the form shows what was submitted, not what was saved before.
  const districts = v.districts !== undefined ? v.districts.split(",").filter(Boolean) : profile.districts;
  const slots = v.slots !== undefined ? parseSlotsParam(v.slots) : profile.availability;
  return (
    // Built again after each failed save, from what was submitted. React resets a form after its action, which put
    // every tick back to the last saved profile (the services' controlled ticks too); a new form has nothing to reset.
    <form key={state.attempt ?? 0} action={action} className="flex max-w-3xl flex-col gap-10" noValidate>
      <p className="text-xs text-muted">Every field is needed unless it says optional.</p>

      {/* Five parts on one long page: these jump to each. One Save at the foot still saves them all. */}
      <nav aria-label="Parts of your profile" className="flex flex-wrap gap-2">
        {PARTS.map((p) => (
          <a key={p.id} href={`#${p.id}`} className="inline-flex min-h-11 items-center rounded-full bg-surface-3 px-4 text-xs font-bold text-text no-underline hover:bg-border hover:no-underline">
            {p.label}
          </a>
        ))}
      </nav>

      <section id="about" className="flex flex-col gap-6">
        <h2 className="text-xl">About you</h2>
        <Field label="One line households read first" hint="What you are like to have in the house. 80 characters." error={state.fieldErrors?.headline}>
          {(a) => <Input {...a} name="headline" maxLength={80} defaultValue={v.headline ?? profile.headline} placeholder="Careful, on time, and I leave the place tidier than I found it." />}
        </Field>
        <Field label="More about you" hint="Experience, what you like doing, anything a household should know." optional error={state.fieldErrors?.bio}>
          {(a) => <Textarea {...a} name="bio" maxLength={600} rows={5} defaultValue={v.bio ?? profile.bio} />}
        </Field>
        <Field label="Years doing this work" error={state.fieldErrors?.years_experience}>
          {(a) => <Input {...a} type="number" name="years_experience" inputMode="numeric" min={0} max={40} className="w-24" defaultValue={v.years_experience ?? String(profile.years_experience)} />}
        </Field>
      </section>

      <section id="services" className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-xl">What you do and what you charge</h2>
          <p className="measure text-text-2">Tick every service you offer and set a rate for each, inside its band. Households only see you for the services you tick.</p>
        </div>
        <ServicesPicker offers={profile.services} values={state.values} error={state.fieldErrors?.services} />
      </section>

      <section id="where" className="flex flex-col gap-6">
        <h2 className="text-xl">Where you work</h2>
        <Field label="Your own district" hint="Where you live. Households there see you first." error={state.fieldErrors?.home_district}>
          {(a) => (
            // Keyed on the value: React sets a select's default only when it mounts, so the reset after a failed save would
            // otherwise put back the saved district instead of the one just chosen.
            <Select key={v.home_district ?? profile.home_district} {...a} name="home_district" defaultValue={v.home_district ?? profile.home_district} className="w-72">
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
        <DistrictPicker selected={districts} otherDefault={otherDefault} error={state.fieldErrors?.districts ?? state.fieldErrors?.districts_other} />
      </section>

      <section id="when" className="flex flex-col gap-4">
        <h2 className="text-xl">When you are free</h2>
        <SlotGrid selected={slots} legend="Windows you could take work in" hint="Tick only the windows you are free now. You can decline any request without penalty, but an accurate grid saves everyone’s time." />
        {state.fieldErrors?.availability ? <p role="alert" className="text-xs font-bold text-danger">{state.fieldErrors.availability}</p> : null}
      </section>

      <section id="documents" className="flex flex-col gap-6">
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
