"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { consentSnapshot, serverConsentSnapshot, subscribeConsent } from "./cookie-choice";

/**
 * One event per page a browser that said yes opens, Find a pro searches included (the server keeps the district, never
 * the postcode). The first one carries where the visit came from: the referrer and any utm_ or ref parameters.
 */
export function Tracker() {
  const pathname = usePathname();
  const search = useSearchParams();
  const landing = useRef(true);
  const allowed = useSyncExternalStore(subscribeConsent, consentSnapshot, serverConsentSnapshot) === "yes";

  const query = search.toString();
  useEffect(() => {
    if (!allowed) return;
    const body = JSON.stringify({ path: pathname, query, referrer: landing.current ? document.referrer : "", landing: landing.current });
    landing.current = false;
    const blob = new Blob([body], { type: "application/json" });
    if (!navigator.sendBeacon?.("/api/events", blob)) {
      void fetch("/api/events", { method: "POST", body, headers: { "Content-Type": "application/json" }, keepalive: true }).catch(() => {});
    }
  }, [allowed, pathname, query]);

  return null;
}
