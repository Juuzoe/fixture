import Link from "next/link";
import { LinkButton } from "./button";
import { IconMenu2 } from "./icons";
import { Logo } from "./logo";

const LINKS = [
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#price", label: "The price" },
  { href: "/for-cleaners", label: "For cleaners" },
];

/** Public pages. One line at desktop; a native disclosure on phones. */
export function SiteHeader() {
  return (
    <header className="gutter sticky top-0 z-sticky border-b border-border bg-bg/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4">
        <Logo capHeight={22} />
        <nav aria-label="Site" className="hidden items-center gap-6 md:flex">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="text-text no-underline hover:underline">
              {l.label}
            </Link>
          ))}
          <Link href="/sign-in" className="text-text no-underline hover:underline">
            Sign in
          </Link>
          <LinkButton href="/#postcode" size="sm">
            Check my postcode
          </LinkButton>
        </nav>
        <details className="relative md:hidden">
          <summary className="flex size-11 cursor-pointer list-none items-center justify-center rounded border border-border-strong [&::-webkit-details-marker]:hidden" aria-label="Menu">
            <IconMenu2 size={22} aria-hidden />
          </summary>
          <nav aria-label="Site" className="absolute right-0 top-full z-dropdown mt-2 flex w-64 flex-col gap-1 rounded border border-border bg-surface p-2 shadow-raised">
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} className="rounded px-3 py-2 text-text no-underline hover:bg-surface-2">
                {l.label}
              </Link>
            ))}
            <Link href="/sign-in" className="rounded px-3 py-2 text-text no-underline hover:bg-surface-2">
              Sign in
            </Link>
            <LinkButton href="/#postcode" size="sm" className="mt-1">
              Check my postcode
            </LinkButton>
          </nav>
        </details>
      </div>
    </header>
  );
}
