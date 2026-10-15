"use client";

import { InlineError } from "./feedback";
import { Button } from "./button";

/** The route-level error state: names the operation, binds retry to it, keeps the detail quiet. */
export function LoadError({ operation, error, reset }: { operation: string; error?: Error & { digest?: string }; reset: () => void }) {
  return (
    <InlineError
      what={`${operation} did not finish.`}
      why="The page hit a problem on our side. Your data is not affected."
      action={
        <Button variant="secondary" size="sm" onClick={reset}>
          Try again
        </Button>
      }
      detail={error?.digest ? `ref ${error.digest}` : error?.message}
    />
  );
}
