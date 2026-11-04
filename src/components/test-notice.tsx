import { IconChevronDown, IconInfoCircle } from "./icons";
import { DEMO_PRO } from "@/lib/demo";
import { isResettingDemo } from "@/server/env";
import { paymentsMode } from "@/server/payments";

/**
 * Above every page of the demo that resets (deploy/README.md, "A demo on Vercel"): what testers are looking at, and
 * how to try both sides. One line on a phone until it is opened; nothing at all anywhere else.
 */
export function TestNotice() {
  if (!isResettingDemo) return null;
  const first = DEMO_PRO.name.split(" ")[0];
  return (
    <details className="group gutter border-b border-warn/30 bg-warn-tint text-xs text-text">
      <summary className="mx-auto flex min-h-11 max-w-6xl cursor-pointer list-none items-center gap-2 py-2 [&::-webkit-details-marker]:hidden">
        <IconInfoCircle size={16} className="shrink-0 text-warn" aria-hidden />
        <span className="flex-1">
          <strong>Test version.</strong> Nothing here is real, and what you add can disappear.
        </span>
        <span className="flex shrink-0 items-center gap-1 font-bold text-link">
          How to try it
          <IconChevronDown size={14} className="transition-transform dur-fast group-open:rotate-180" aria-hidden />
        </span>
      </summary>
      <ul className="mx-auto flex max-w-6xl list-disc flex-col gap-2 pb-3 pl-8">
        <li>
          Book as a household: search a covered postcode such as <span className="font-mono">B15 2TT</span>, pick a pro, and make an account with any email when you book.
          {paymentsMode() === "test-double" ? " Pay with one of the test cards the booking form lists. No card is ever charged." : null}
        </li>
        <li>
          See the pro side: sign in as {first}, with <span className="font-mono">{DEMO_PRO.email}</span> and the password <span className="font-mono">{DEMO_PRO.password}</span>. {first} has requests waiting to accept or decline.
        </li>
        <li>No email leaves the site, so the reminder to confirm your address can be ignored. The data goes back to the start whenever the site restarts.</li>
      </ul>
    </details>
  );
}
