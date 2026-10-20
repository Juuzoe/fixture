import Link from "next/link";
import { BRAND } from "@/lib/brand";
import { Logo } from "./logo";

export function SiteFooter() {
  return (
    <footer className="gutter mt-24 border-t border-border py-12">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 md:flex-row md:items-start md:justify-between">
        <div className="flex flex-col gap-3">
          <Logo capHeight={16} />
          <p className="measure text-text-2">
            Weekly and fortnightly home cleaning in south-west Birmingham, Sutton Coldfield and Solihull. The cleaner is self-employed; {BRAND.name} introduces, takes payment as their agent, and keeps £4.00 an hour.
          </p>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-12 gap-y-2 text-text-2">
          <Link href="/#how-it-works">How it works</Link>
          <Link href="/for-cleaners">For cleaners</Link>
          <Link href="/#price">The price</Link>
          <Link href="/sign-in">Sign in</Link>
          <Link href="/terms">Terms</Link>
          <Link href="/privacy">Privacy</Link>
        </nav>
      </div>
      <p className="mx-auto mt-8 max-w-6xl text-xs text-muted">
        {BRAND.name} is a pilot. Write to <a href={`mailto:${BRAND.supportEmail}`}>{BRAND.supportEmail}</a> with anything at all.
      </p>
    </footer>
  );
}
