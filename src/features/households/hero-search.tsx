"use client";

import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent } from "react";
import { Button, LinkButton } from "@/components/button";
import { Notice } from "@/components/feedback";
import { IconArrowRight, IconChevronDown, IconMapPin, IconSearch } from "@/components/icons";
import { districtLabel, isLaunchDistrict } from "@/lib/districts";
import { districtOf, normalisePostcode, POSTCODE_INVALID } from "@/lib/postcode";
import { SERVICES, serviceById, type ServiceId } from "@/lib/services";
import { WaitlistForm } from "./waitlist-form";

type Result =
  | { kind: "idle" }
  | { kind: "empty" }
  | { kind: "invalid" }
  | { kind: "covered"; postcode: string; district: string; service: ServiceId }
  | { kind: "not-yet"; postcode: string; district: string };

function findHref(postcode: string, service: ServiceId): string {
  return `/find?service=${service}&postcode=${encodeURIComponent(postcode)}`;
}

/**
 * The landing page's first job, laid out as one white search bar: what you need, where, and the button.
 * Pure client logic: the district list ships with the page, so there is no request to wait for. A covered postcode
 * goes straight on to Find a pro, which needs no account; before the page is interactive, the form goes there itself.
 */
export function HeroSearch({ defaultService = "cleaning" }: { defaultService?: ServiceId }) {
  const router = useRouter();
  const [result, setResult] = useState<Result>({ kind: "idle" });
  const [service, setService] = useState<ServiceId>(defaultService);
  const [value, setValue] = useState("");
  const serviceId = useId();
  const postcodeId = useId();
  const errorId = useId();

  function check(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!value.trim()) return setResult({ kind: "empty" });
    const postcode = normalisePostcode(value);
    const district = postcode ? districtOf(postcode) : null;
    if (!postcode || !district) return setResult({ kind: "invalid" });
    if (!isLaunchDistrict(district)) return setResult({ kind: "not-yet", postcode, district });
    setResult({ kind: "covered", postcode, district, service });
    router.push(findHref(postcode, service));
  }

  const error = result.kind === "empty" ? "Type your postcode to see who covers it." : result.kind === "invalid" ? POSTCODE_INVALID : null;

  return (
    <div id="postcode" className="flex flex-col gap-4">
      <form
        action="/find"
        method="get"
        onSubmit={check}
        noValidate
        className="flex flex-col gap-2 rounded bg-surface p-2 text-text md:flex-row md:items-center md:gap-0 md:rounded-full"
      >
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
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="search"
            placeholder="Your postcode"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            className="h-12 w-full rounded-full bg-transparent pl-12 pr-4 font-mono uppercase placeholder:font-sans placeholder:normal-case focus-visible:outline-offset-0"
          />
        </div>
        <Button type="submit" icon={<IconArrowRight size={18} className="nudge" />} iconPosition="end" className="md:ml-2">
          Find a pro
        </Button>
      </form>
      {error ? (
        <p id={errorId} role="alert" className="font-bold">
          {error}
        </p>
      ) : null}
      <div aria-live="polite" className="text-text">
        {/* Shown while the list loads, with the link in case it does not. */}
        {result.kind === "covered" ? (
          <Notice tone="ok" title={`${districtLabel(result.district)} is covered.`}>
            <div className="flex flex-col gap-3">
              <p>Tick when the work could happen and see which {serviceById(result.service).pros} are free. No account needed to look.</p>
              <div>
                <LinkButton href={findHref(result.postcode, result.service)}>See who is free in {result.district}</LinkButton>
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
