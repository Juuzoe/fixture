import { IconChevronDown, IconInfoCircle } from "./icons";
import { isResettingDemo } from "@/server/env";

/**
 * Above every page of the read-only portfolio demo (deploy/README.md, "A demo on Vercel"): what visitors are looking
 * at. One line on a phone until it is opened; nothing at all anywhere else.
 */
export function TestNotice() {
  if (!isResettingDemo) return null;
  return (
    <details className="group gutter border-b border-warn/30 bg-warn-tint text-xs text-text">
      <summary className="mx-auto flex min-h-11 max-w-6xl cursor-pointer list-none items-center gap-2 py-2 [&::-webkit-details-marker]:hidden">
        <IconInfoCircle size={16} className="shrink-0 text-warn" aria-hidden />
        <span className="flex-1">
          <strong>Demo.</strong> This is a portfolio copy of a retired service.
        </span>
        <span className="flex shrink-0 items-center gap-1 font-bold text-link">
          About it
          <IconChevronDown size={14} className="transition-transform dur-fast group-open:rotate-180" aria-hidden />
        </span>
      </summary>
      <ul className="mx-auto flex max-w-6xl list-disc flex-col gap-2 pb-3 pl-8">
        <li>Fixture was a home-services marketplace for south-west Birmingham, built to launch stage in 2026.</li>
        <li>Every pro, review and booking here is made up.</li>
        <li>
          Search a postcode such as <span className="font-mono">B15 2TT</span> to see the pros who cover it.
        </li>
        <li>Forms check what you type and save nothing. No card is charged and no email is sent.</li>
      </ul>
    </details>
  );
}
