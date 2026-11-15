"use client";

import { InlineError } from "./feedback";
import { Button } from "./button";
import { BRAND } from "@/lib/brand";

/** The route-level error state: names the operation, binds retry to it, keeps the detail quiet. */
export function LoadError({ operation, error, reset }: { operation: string; error?: Error & { digest?: string }; reset: () => void }) {
  return (
    <InlineError
      what={`${operation} did not finish.`}
      why={`The page hit a problem on our side. If trying again does not help, write to ${BRAND.supportEmail}${error?.digest ? " and quote the reference below" : ""}.`}
      action={
        <Button variant="secondary" size="sm" onClick={reset}>
          Try again
        </Button>
      }
      detail={error?.digest ? `ref ${error.digest}` : error?.message}
    />
  );
}
