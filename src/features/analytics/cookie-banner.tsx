"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/button";
import { consentSnapshot, onOpenCookieChoice, serverConsentSnapshot, setConsent, subscribeConsent } from "./cookie-choice";

/**
 * Asks once whether analytics cookies may be used, with "no" as easy as "yes" (ICO guidance). Nothing is recorded before
 * a yes. Shown once the page is in the browser, because a prerendered page cannot know the browser's cookies.
 *
 * A bar across the bottom that is part of the page, not laid over it: it is the last thing in the document and sticks
 * to the bottom of the screen until the page is scrolled to its end. So the page is always tall enough to scroll what
 * is under the bar clear of it, and nothing above it moves when it arrives. As a card in a corner it sat on a button
 * whichever corner it was given: bottom left, "See who is free" on Find a pro, on a page too short to scroll; bottom
 * right, a pro's Accept.
 */
export function CookieBanner() {
  const choice = useSyncExternalStore(subscribeConsent, consentSnapshot, serverConsentSnapshot);
  const [reopened, setReopened] = useState(false);
  // What had focus when "Cookie settings" was pressed, to hand focus back to once the question is answered.
  const opener = useRef<HTMLElement | null>(null);
  useEffect(
    () =>
      onOpenCookieChoice(() => {
        opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        setReopened(true);
      }),
    [],
  );
  const showing = choice !== "server" && (choice === "unset" || reopened);

  // Its height, for anything else fixed to the bottom of the screen (the booking bar on a profile) to sit above it.
  const bar = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = bar.current;
    if (!showing || !el) return;
    const publish = () => document.documentElement.style.setProperty("--cookie-bar", `${el.offsetHeight}px`);
    publish();
    const ro = new ResizeObserver(publish);
    ro.observe(el);
    return () => {
      ro.disconnect();
      document.documentElement.style.removeProperty("--cookie-bar");
    };
  }, [showing]);

  // Asked for from a button that may be a screen away (the account menu, the privacy page): focus comes to the bar,
  // not left on the button with the bar thirty-five Tab presses further on.
  useEffect(() => {
    if (reopened) bar.current?.focus();
  }, [reopened]);

  if (!showing) return null;
  const choose = (c: "yes" | "no") => {
    setConsent(c);
    setReopened(false);
    // And back again: to the button that asked, or, when that was in a menu that has since closed, to the menu's own.
    const from = opener.current;
    opener.current = null;
    const closedMenu = from?.closest("details:not([open])");
    const back = !from?.isConnected ? null : closedMenu ? closedMenu.querySelector<HTMLElement>("summary") : from;
    back?.focus();
  };
  return (
    <section ref={bar} tabIndex={-1} aria-label="Cookie choice" className="arrive-late safe-pb gutter sticky bottom-0 z-toast w-full shrink-0 border-t border-border bg-surface pt-3 shadow-raised md:pb-3">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 md:flex-row md:items-center md:justify-between md:gap-8">
        {/* On a wide screen the words take the width, so the bar is three lines tall and hides as little as it can. */}
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="font-bold">Can we count your visit?</p>
          <p className="text-xs text-text-2">
            <span className="max-md:hidden">
              Essential cookies keep you signed in. With your OK we also use analytics cookies to see which pages and searches people use, so we learn who Fixture is for and where to grow. We never show ads or sell data.{" "}
            </span>
            {/* On a phone the long version took a quarter of the first screen. The privacy page has the rest. */}
            <span className="md:hidden">With your OK, an analytics cookie counts which pages people use. </span>
            <Link href="/privacy#cookies">How we use them</Link>.
          </p>
          {choice !== "unset" ? <p className="text-xs text-muted">Your choice now: {choice === "yes" ? "analytics allowed" : "essential only"}.</p> : null}
        </div>
        <div className="grid shrink-0 grid-cols-2 gap-2">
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
