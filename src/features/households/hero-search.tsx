"use client";

import { useId, useState, type FormEvent } from "react";
import { Button, LinkButton } from "@/components/button";
import { Notice } from "@/components/feedback";
import { IconArrowRight, IconChevronDown, IconMapPin, IconSearch } from "@/components/icons";
import { districtLabel, isLaunchDistrict } from "@/lib/districts";
import { districtOf, normalisePostcode } from "@/lib/postcode";
import { SERVICES, serviceById, type ServiceId } from "@/lib/services";
import { WaitlistForm } from "./waitlist-form";

type Result =
  | { kind: "idle" }
  | { kind: "invalid" }
  | { kind: "covered"; postcode: string; district: string; service: ServiceId }
  | { kind: "not-yet"; postcode: string; district: string };

/**
 * The landing page's first job, laid out as one white search bar: what you need, where, and the button.
 * Pure client logic: the district list ships with the page, so there is no request to wait for.
 */
export function HeroSearch({ defaultService = "cleaning" }: { defaultService?: ServiceId }) {
  const [result, setResult] = useState<Result>({ kind: "idle" });
  const [service, setService] = useState<ServiceId>(defaultService);
  const [value, setValue] = useState("");
  const serviceId = useId();
  const postcodeId = useId();
  const errorId = useId();

  function check(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const postcode = normalisePostcode(value);
    const district = postcode ? districtOf(postcode) : null;
    if (!postcode || !district) return setResult({ kind: "invalid" });
    setResult(isLaunchDistrict(district) ? { kind: "covered", postcode, district, service } : { kind: "not-yet", postcode, district });
  }

  return (
    <div id="postcode" className="flex flex-col gap-4">
      <form onSubmit={check} noValidate className="flex flex-col gap-2 rounded bg-surface p-2 text-text md:flex-row md:items-center md:gap-0 md:rounded-full">
        <div className="relative flex flex-1 items-center">
          <IconSearch size={20} className="pointer-events-none absolute left-4 text-muted" aria-hidden />
          <label htmlFor={serviceId} className="sr-only">
            What do you need done?
          </label>
          <select
            id={serviceId}
            name="service"
            value={service}
            onChange={(e) => setService(e.target.value as ServiceId)}
            className="h-12 w-full appearance-none rounded-full bg-transparent pl-12 pr-10 font-bold focus-visible:outline-offset-0"
          >
            {SERVICES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <IconChevronDown size={18} className="pointer-events-none absolute right-4 text-muted" aria-hidden />
        </div>
        <span aria-hidden className="hidden h-8 w-px bg-border md:block" />
        <div className="relative flex items-center md:w-52">
          <IconMapPin size={20} className="pointer-events-none absolute left-4 text-muted" aria-hidden />
          <label htmlFor={postcodeId} className="sr-only">
            Your postcode
          </label>
          <input
            id={postcodeId}
            name="postcode"
            autoComplete="postal-code"
            placeholder="Your postcode"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            aria-invalid={result.kind === "invalid" || undefined}
            aria-describedby={result.kind === "invalid" ? errorId : undefined}
            className="h-12 w-full rounded-full bg-transparent pl-12 pr-4 font-mono uppercase placeholder:font-sans placeholder:normal-case focus-visible:outline-offset-0"
          />
        </div>
        <Button type="submit" icon={<IconArrowRight size={18} />} iconPosition="end" className="md:ml-2">
          Find a pro
        </Button>
      </form>
      {result.kind === "invalid" ? (
        <p id={errorId} role="alert" className="font-bold">
          That does not look like a UK postcode. Try B15 2TT.
        </p>
      ) : null}
      <div aria-live="polite" className="text-text">
        {result.kind === "covered" ? (
          <Notice tone="ok" title={`${districtLabel(result.district)} is covered.`}>
            <div className="flex flex-col gap-3">
              <p>Create a household account, tick when the work could happen, and see which {serviceById(result.service).pros} are free.</p>
              <div>
                <LinkButton href={`/sign-up?role=household&postcode=${encodeURIComponent(result.postcode)}&service=${result.service}`}>
                  See who is free in {result.district}
                </LinkButton>
              </div>
            </div>
          </Notice>
        ) : null}
        {result.kind === "not-yet" ? (
          <Notice tone="warn" title={`${result.district} is not covered yet.`}>
            <div className="flex flex-col gap-3">
              <p>We add districts as pros join them. Leave your email and we tell you the day {result.district} opens.</p>
              <WaitlistForm postcode={result.postcode} />
            </div>
          </Notice>
        ) : null}
      </div>
    </div>
  );
}
