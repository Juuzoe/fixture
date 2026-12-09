import Link from "next/link";
import { CookieSettingsButton } from "@/features/analytics/cookie-settings-button";
import { BRAND } from "@/lib/brand";
import { isResettingDemo } from "@/server/env";
import { SERVICES } from "@/lib/services";
import { Logo } from "./logo";
import { Stamp } from "./stamp";

export function SiteFooter() {
  return (
    <footer className="band-quiet gutter border-t border-border py-12">
      <div className="mx-auto grid max-w-6xl gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="flex flex-col gap-4">
          <Logo capHeight={18} />
          <p className="text-lg font-bold">{BRAND.tagline}</p>
          <p className="measure text-xs text-text-2">
            Pros are self-employed and set their own rates. {BRAND.name} introduces them, takes payment as their agent, and adds a fee to each booking, worked out in public. South-west Birmingham, Sutton Coldfield and Solihull.
          </p>
          <Stamp className="self-start" title="Every pro is met in person before they are listed">
            Vetted
          </Stamp>
        </div>
        <nav aria-label="Services" className="flex flex-col text-text-2 md:gap-2 [&>a]:py-2 md:[&>a]:py-0">
          <h2 className="text-base">Services</h2>
          {SERVICES.map((s) => (
            <Link key={s.id} href={`/services/${s.id}`}>
              {s.name}
            </Link>
          ))}
        </nav>
        <nav aria-label="Households" className="flex flex-col text-text-2 md:gap-2 [&>a]:py-2 md:[&>a]:py-0">
          <h2 className="text-base">Households</h2>
          <Link href="/#how-it-works">How it works</Link>
          <Link href="/pricing">How the fee works</Link>
          <Link href="/blog">Guides</Link>
          <Link href="/#areas">Areas we cover</Link>
          <Link href="/sign-up?role=household">Sign up</Link>
          <Link href="/sign-in">Sign in</Link>
        </nav>
        <nav aria-label="Pros and Fixture" className="flex flex-col text-text-2 md:gap-2 [&>a]:py-2 md:[&>a]:py-0">
          <h2 className="text-base">Pros</h2>
          <Link href="/for-pros">How it works for pros</Link>
          <Link href="/sign-up?role=cleaner">Create a pro account</Link>
          <h2 className="pt-4 text-base">{BRAND.name}</h2>
          <Link href="/terms">Terms</Link>
          <Link href="/privacy">Privacy</Link>
          {isResettingDemo ? null : (
            <>
              <CookieSettingsButton className="py-2 md:py-0" />
              <a href={`mailto:${BRAND.supportEmail}`}>Contact</a>
            </>
          )}
        </nav>
      </div>
      <p className="mx-auto mt-10 max-w-6xl border-t border-border pt-6 text-xs text-muted">
        {isResettingDemo ? (
          <>This is a portfolio demo of {BRAND.name}. Every pro and booking on it is made up.</>
        ) : (
          <>
            {BRAND.name} is a pilot. Write to <a href={`mailto:${BRAND.supportEmail}`}>{BRAND.supportEmail}</a> with anything at all.
          </>
        )}
      </p>
    </footer>
  );
}
