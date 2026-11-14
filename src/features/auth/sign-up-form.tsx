"use client";

import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import { Button } from "@/components/button";
import { useFocusFirstError } from "@/components/use-focus-first-error";
import { InlineError } from "@/components/feedback";
import { ChoiceTile, Field, Input, Legend, Select } from "@/components/field";
import { HEARD_FROM } from "@/lib/heard-from";
import { serviceById, type ServiceId } from "@/lib/services";
import { signUp, type AuthState } from "./actions";

export function SignUpForm({
  initialRole,
  service,
  initialPostcode,
  signInHref = "/sign-in",
  next,
  slots,
}: {
  initialRole?: "household" | "cleaner";
  service?: ServiceId;
  initialPostcode?: string;
  /** Carries where they were heading, so signing in instead lands in the same place. */
  signInHref?: string;
  /** The pro profile a household was booking from, to go back to once the account is made. */
  next?: string;
  /** The windows a household searched before signing up, as "2am,4am": they become its own. */
  slots?: string;
}) {
  const [state, action, pending] = useActionState<AuthState, FormData>(signUp, {});
  const formRef = useRef<HTMLFormElement>(null);
  useFocusFirstError(state.fieldErrors, formRef, state.error);
  const [role, setRole] = useState<"household" | "cleaner">((state.values?.role as "household" | "cleaner") || initialRole || "household");
  const v = state.values ?? {};
  return (
    <form ref={formRef} action={action} className="flex flex-col gap-6" noValidate>
      {service ? <input type="hidden" name="service" value={service} /> : null}
      {next ? <input type="hidden" name="next" value={next} /> : null}
      {slots ? <input type="hidden" name="slots" value={slots} /> : null}
      {state.error ? <InlineError what={state.error} /> : null}
      <fieldset className="flex flex-col gap-3">
        <Legend>Which are you?</Legend>
        <div className="grid grid-cols-2 gap-3">
          <ChoiceTile type="radio" name="role" value="household" label="I need help at home" detail={service ? serviceById(service).name : "Cleaning, repairs, garden"} checked={role === "household"} onChange={() => setRole("household")} />
          <ChoiceTile type="radio" name="role" value="cleaner" label="I am a pro" detail="Self-employed" checked={role === "cleaner"} onChange={() => setRole("cleaner")} />
        </div>
        {state.fieldErrors?.role ? (
          <p role="alert" className="text-xs font-bold text-danger">
            {state.fieldErrors.role}
          </p>
        ) : null}
      </fieldset>

      <Field label="Your name" error={state.fieldErrors?.name}>
        {(aria) => <Input {...aria} name="name" autoComplete="name" required defaultValue={v.name ?? ""} />}
      </Field>
      <Field label="Email" error={state.fieldErrors?.email}>
        {(aria) => <Input {...aria} type="email" name="email" autoComplete="email" inputMode="email" required defaultValue={v.email ?? ""} />}
      </Field>
      <Field label="Mobile number" hint="Shown to the other side only once an introduction is accepted." error={state.fieldErrors?.phone}>
        {(aria) => <Input {...aria} type="tel" name="phone" autoComplete="tel" inputMode="tel" className="w-56" defaultValue={v.phone ?? ""} />}
      </Field>
      {role === "household" ? (
        <Field label="Postcode" hint="We only show pros who cover your district." error={state.fieldErrors?.postcode}>
          {(aria) => <Input {...aria} name="postcode" autoComplete="postal-code" autoCapitalize="characters" autoCorrect="off" spellCheck={false} className="w-40 font-mono uppercase" placeholder="B15 2TT" required defaultValue={v.postcode ?? initialPostcode ?? ""} />}
        </Field>
      ) : null}
      <Field label="Password" hint="8 characters minimum." error={state.fieldErrors?.password}>
        {(aria) => <Input {...aria} type="password" name="password" autoComplete="new-password" required minLength={8} />}
      </Field>
      <Field label="How did you hear about Fixture?" optional hint="It tells us where to find more people like you.">
        {(aria) => (
          <Select key={v.heard_from ?? ""} {...aria} name="heard_from" defaultValue={v.heard_from ?? ""} className="w-full max-w-sm">
            <option value="">Choose one</option>
            {HEARD_FROM.map((h) => (
              <option key={h.id} value={h.id}>
                {h.label}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" loading={pending}>
          Create account
        </Button>
        <Link href={signInHref}>I already have one</Link>
      </div>
      <p className="text-xs text-muted">
        By creating an account you confirm you are 18 or over, and agree to the <Link href="/terms">terms</Link> and the <Link href="/privacy">privacy notice</Link>.
      </p>
    </form>
  );
}
