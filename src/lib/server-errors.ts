// What is kept of an error the server caught, for /admin/health. Pure, so node:test can import it.

/** How long an error stays listed after it was last seen. */
export const ERROR_KEEP_DAYS = 30;

const MAX_TEXT = 300;

/**
 * An error's text as it is stored: one line, cut to a length, with anything shaped like an email address or a phone or
 * card number taken out. An error message is written by code, but it can quote what a person typed.
 */
export function scrubErrorText(text: string): string {
  return text
    .replace(/\s+/g, " ")
    .replace(/[^\s@<>"'()]+@[^\s@<>"'()]+\.[a-z]{2,}/gi, "[email]")
    .replace(/\+?(?:\d ?){9,}/g, "[number] ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_TEXT);
}

/**
 * Next names a route by its file: /(site)/(app)/introductions/[id]/page. The folders in brackets and the file's own
 * name are how the code is laid out, not part of any address, so the list shows /introductions/[id].
 */
export function routePattern(routePath: string): string {
  return routePath.replace(/\/\([^/)]+\)/g, "").replace(/\/(page|route)$/, "") || "/";
}

export type ErrorFacts = { message: string; digest: string };

/** The message and Next's reference for it (the "ref" an error page shows), from whatever was thrown. */
export function errorFacts(err: unknown): ErrorFacts {
  const named = err instanceof Error && err.name && err.name !== "Error" ? `${err.name}: ` : "";
  const text = err instanceof Error ? `${named}${err.message}` : typeof err === "string" ? err : "";
  const digest = typeof err === "object" && err !== null && "digest" in err ? String((err as { digest: unknown }).digest ?? "") : "";
  return { message: scrubErrorText(text) || "An error with no message", digest: digest.slice(0, 64) };
}
