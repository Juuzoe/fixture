"use client";

import { BRAND } from "@/lib/brand";

/** The last boundary. Renders its own html because the root layout itself failed. */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en-GB">
      <body style={{ fontFamily: "system-ui, sans-serif", padding: 32, maxWidth: 640 }}>
        <h1>Fixture could not load.</h1>
        <p>
          The page hit a problem on our side. If trying again does not help, write to {BRAND.supportEmail}
          {error.digest ? " and quote the reference below" : ""}.
        </p>
        <button type="button" onClick={reset} style={{ padding: "12px 20px", fontWeight: 700 }}>
          Try again
        </button>
        {error.digest ? <p style={{ fontSize: 12, opacity: 0.7 }}>ref {error.digest}</p> : null}
      </body>
    </html>
  );
}
