"use client";

import { CONSENT_COOKIE, CONSENT_MAX_AGE, VISITOR_COOKIE, VISITOR_ID } from "./consent";

const OPEN_EVENT = "fixture:cookie-choice";

function readCookie(name: string): string | undefined {
  return document.cookie
    .split("; ")
    .find((c) => c.startsWith(`${name}=`))
    ?.slice(name.length + 1);
}

function writeCookie(name: string, value: string, maxAge: number) {
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${name}=${value}; Path=/; Max-Age=${maxAge}; SameSite=Lax${secure}`;
}

export function consentChoice(): "yes" | "no" | undefined {
  const v = readCookie(CONSENT_COOKIE);
  return v === "yes" || v === "no" ? v : undefined;
}

export function visitorId(): string | undefined {
  const v = readCookie(VISITOR_COOKIE);
  return v && VISITOR_ID.test(v) ? v : undefined;
}

/** Records the answer. A "no" also removes the visitor id, so nothing after it can be tied to what came before. */
export function setConsent(choice: "yes" | "no") {
  writeCookie(CONSENT_COOKIE, choice, CONSENT_MAX_AGE);
  if (choice === "yes") {
    if (!visitorId()) writeCookie(VISITOR_COOKIE, crypto.randomUUID().replaceAll("-", "").slice(0, 24), CONSENT_MAX_AGE);
  } else {
    writeCookie(VISITOR_COOKIE, "", 0);
  }
  window.dispatchEvent(new Event(CHANGED));
}

const CHANGED = "fixture:consent-changed";

/** For useSyncExternalStore: told whenever the answer changes in this tab. */
export function subscribeConsent(fn: () => void): () => void {
  window.addEventListener(CHANGED, fn);
  return () => window.removeEventListener(CHANGED, fn);
}

/** "unset" until the question is answered. The server cannot know, and says "server". */
export function consentSnapshot(): "yes" | "no" | "unset" {
  return consentChoice() ?? "unset";
}
export const serverConsentSnapshot = () => "server" as const;

/** Opens the cookie question again, from the footer, the account menu or the privacy page. */
export function openCookieChoice() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

export function onOpenCookieChoice(fn: () => void): () => void {
  window.addEventListener(OPEN_EVENT, fn);
  return () => window.removeEventListener(OPEN_EVENT, fn);
}
