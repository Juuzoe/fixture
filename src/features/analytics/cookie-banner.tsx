"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/button";
import { consentSnapshot, onOpenCookieChoice, serverConsentSnapshot, setConsent, subscribeConsent } from "./cookie-choice";

/**
 * Asks once whether analytics cookies may be used, with "no" as easy as "yes" (ICO guidance). Nothing is recorded before
 * a yes. Shown once the page is in the browser, because a prerendered page cannot know the browser's cookies.
 */
export function CookieBanner() {
  const choice = useSyncExternalStore(subscribeConsent, consentSnapshot, serverConsentSnapshot);
  const [reopened, setReopened] = useState(false);
  useEffect(() => onOpenCookieChoice(() => setReopened(true)), []);

  if (choice === "server" || (choice !== "unset" && !reopened)) return null;
  const choose = (c: "yes" | "no") => {
    setConsent(c);
    setReopened(false);
  };
  return (
    <section
      aria-label="Cookie choice"
      className="arrive-late safe-pb fixed inset-x-0 bottom-0 z-toast border-t border-border bg-surface px-4 pt-4 shadow-raised sm:inset-x-auto sm:bottom-4 sm:left-4 sm:max-w-md sm:rounded sm:border sm:pb-4"
    >
      <div className="flex flex-col gap-3">
        <p className="font-bold">Can we count your visit?</p>
        <p className="text-xs text-text-2">
          Essential cookies keep you signed in. With your OK we also use analytics cookies to see which pages and searches people use, so we learn who Fixture is for and where to
          grow. No ads, and nothing is sold. <Link href="/privacy#cookies">How we use them</Link>.
        </p>
        {choice !== "unset" ? <p className="text-xs text-muted">Your choice now: {choice === "yes" ? "analytics allowed" : "essential only"}.</p> : null}
        <div className="grid grid-cols-2 gap-2">
          <Button type="button" variant="secondary" size="sm" onClick={() => choose("yes")}>
            Allow analytics
          </Button>
          <Button type="button" variant="secondary" size="sm" onClick={() => choose("no")}>
            Essential only
          </Button>
        </div>
      </div>
    </section>
  );
}
