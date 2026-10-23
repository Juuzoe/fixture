import Link from "next/link";
import { SERVICES } from "@/lib/services";
import { LinkButton } from "./button";
import { IconChevronDown, IconMenu2 } from "./icons";
import { Logo } from "./logo";
import { ServiceIcon } from "./service-icon";

/** Public pages. One line at desktop with a services menu; a native disclosure on phones. Both menus work without JavaScript. */
export function SiteHeader() {
  return (
    <header className="gutter sticky top-0 z-sticky border-b border-border bg-bg/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4">
        <Logo capHeight={22} />
        <nav aria-label="Site" className="hidden items-center gap-2 md:flex">
          <details className="group relative">
            <summary className="flex h-11 cursor-pointer items-center gap-1 rounded-full px-4 font-bold hover:bg-surface-2">
              Services <IconChevronDown size={16} className="transition-transform dur-fast group-open:rotate-180" aria-hidden />
            </summary>
            <ul className="absolute right-0 top-full z-dropdown mt-2 grid w-80 gap-1 rounded border border-border bg-surface p-2 shadow-raised">
              {SERVICES.map((s) => (
                <li key={s.id}>
                  <Link href={`/sign-up?role=household&service=${s.id}`} className="flex items-center gap-3 rounded px-3 py-2 text-text no-underline hover:bg-surface-2">
                    <ServiceIcon id={s.id} size={22} className="text-text-2" />
                    {s.name}
                  </Link>
                </li>
              ))}
            </ul>
          </details>
          <Link href="/#how-it-works" className="flex h-11 items-center rounded-full px-4 font-bold text-text no-underline hover:bg-surface-2 hover:no-underline">
            How it works
          </Link>
          <Link href="/for-pros" className="flex h-11 items-center rounded-full px-4 font-bold text-text no-underline hover:bg-surface-2 hover:no-underline">
            Join as a pro
          </Link>
          <LinkButton href="/sign-in" variant="outline" className="ml-2">
            Sign in
          </LinkButton>
          <LinkButton href="/sign-up?role=household">
            Sign up
          </LinkButton>
        </nav>
        <details className="relative md:hidden">
          <summary className="flex size-11 cursor-pointer list-none items-center justify-center rounded-full border border-border-strong [&::-webkit-details-marker]:hidden" aria-label="Menu">
            <IconMenu2 size={22} aria-hidden />
          </summary>
          <nav aria-label="Site" className="absolute right-0 top-full z-dropdown mt-2 flex w-72 flex-col gap-1 rounded border border-border bg-surface p-2 shadow-raised">
            {SERVICES.map((s) => (
              <Link key={s.id} href={`/sign-up?role=household&service=${s.id}`} className="flex items-center gap-3 rounded px-3 py-2 text-text no-underline hover:bg-surface-2">
                <ServiceIcon id={s.id} size={20} className="text-text-2" />
                {s.name}
              </Link>
            ))}
            <hr className="my-1" />
            <Link href="/#how-it-works" className="rounded px-3 py-2 text-text no-underline hover:bg-surface-2">
              How it works
            </Link>
            <Link href="/blog" className="rounded px-3 py-2 text-text no-underline hover:bg-surface-2">
              Guides
            </Link>
            <Link href="/for-pros" className="rounded px-3 py-2 text-text no-underline hover:bg-surface-2">
              Join as a pro
            </Link>
            <Link href="/sign-in" className="rounded px-3 py-2 text-text no-underline hover:bg-surface-2">
              Sign in
            </Link>
            <LinkButton href="/sign-up?role=household" size="sm" className="mt-1">
              Sign up
            </LinkButton>
          </nav>
        </details>
      </div>
    </header>
  );
}
