"use client";

import { useState, type FormEvent } from "react";
import { Button, LinkButton } from "@/components/button";
import { Notice } from "@/components/feedback";
import { Field, Input } from "@/components/field";
import { districtLabel, isLaunchDistrict } from "@/lib/districts";
import { districtOf, normalisePostcode } from "@/lib/postcode";
import { WaitlistForm } from "./waitlist-form";

type Result = { kind: "idle" } | { kind: "invalid" } | { kind: "covered"; postcode: string; district: string } | { kind: "not-yet"; postcode: string; district: string };

/** The landing page’s first job. Pure client logic: the district list ships with the page, so there is no request to wait for. */
export function PostcodeCheck() {
  const [result, setResult] = useState<Result>({ kind: "idle" });
  const [value, setValue] = useState("");

  function check(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const postcode = normalisePostcode(value);
    const district = postcode ? districtOf(postcode) : null;
    if (!postcode || !district) return setResult({ kind: "invalid" });
    setResult(isLaunchDistrict(district) ? { kind: "covered", postcode, district } : { kind: "not-yet", postcode, district });
  }

  return (
    <div id="postcode" className="flex flex-col gap-4">
      <form onSubmit={check} className="flex flex-col gap-3 sm:flex-row sm:items-end" noValidate>
        <Field label="Your postcode" error={result.kind === "invalid" ? "That does not look like a UK postcode. Try B15 2TT." : undefined}>
          {(a) => <Input {...a} name="postcode" autoComplete="postal-code" className="w-44 font-mono uppercase" placeholder="B15 2TT" value={value} onChange={(e) => setValue(e.target.value)} />}
        </Field>
        <Button type="submit">Check my postcode</Button>
      </form>
      <div aria-live="polite">
        {result.kind === "covered" ? (
          <Notice tone="ok" title={`${districtLabel(result.district)} is covered.`}>
            <div className="flex flex-col gap-3">
              <p>Create a household account, tick when the clean could happen, and see who is free.</p>
              <div>
                <LinkButton href={`/sign-up?role=household&postcode=${encodeURIComponent(result.postcode)}`}>See who is free in {result.district}</LinkButton>
              </div>
            </div>
          </Notice>
        ) : null}
        {result.kind === "not-yet" ? (
          <Notice tone="warn" title={`${result.district} is not covered yet.`}>
            <div className="flex flex-col gap-3">
              <p>We add districts as cleaners join them. Leave your email and we tell you the day {result.district} opens.</p>
              <WaitlistForm postcode={result.postcode} />
            </div>
          </Notice>
        ) : null}
      </div>
    </div>
  );
}
