import Link from "next/link";
import { Suspense } from "react";
import { HeaderAccount, MobileAuthLinks, MobileSignedOutLinks, SignedOutButtons } from "@/features/auth/header-account";
import { SERVICES } from "@/lib/services";
import { IconChevronDown, IconMenu2 } from "./icons";
import { Logo } from "./logo";
import { Menu } from "./menu";
import { ServiceIcon } from "./service-icon";

/**
 * Public pages. One line at desktop with a services menu; a native disclosure on phones. Both menus work without
 * JavaScript, and with it they close when one of their links is pressed (components/menu.tsx). The right-hand end knows who is signed in (features/auth/header-account.tsx): an account gets its name menu.
 */
export function SiteHeader() {
  return (
    <header className="gutter sticky top-0 z-sticky border-b border-border bg-bg">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4">
        <Logo capHeight={22} />
        <nav aria-label="Site" className="hidden items-center gap-2 md:flex">
          <Menu className="group relative">
            <summary className="flex h-11 cursor-pointer items-center gap-1 rounded-full px-4 font-bold hover:bg-surface-2">
              Services <IconChevronDown size={16} className="transition-transform dur-fast group-open:rotate-180" aria-hidden />
            </summary>
            <ul className="menu-in absolute right-0 top-full z-dropdown mt-2 grid w-80 gap-1 rounded border border-border bg-surface p-2 shadow-raised">
              {SERVICES.map((s) => (
                <li key={s.id}>
                  <Link href={`/find?service=${s.id}`} className="flex items-center gap-3 rounded px-3 py-2 text-text no-underline hover:bg-surface-2">
                    <ServiceIcon id={s.id} size={22} className="text-text-2" />
                    {s.name}
                  </Link>
                </li>
              ))}
            </ul>
          </Menu>
          <Link href="/#how-it-works" className="flex h-11 items-center rounded-full px-4 font-bold text-text no-underline hover:bg-surface-2 hover:no-underline">
            How it works
          </Link>
          <Link href="/for-pros" className="flex h-11 items-center rounded-full px-4 font-bold text-text no-underline hover:bg-surface-2 hover:no-underline">
            Join as a pro
          </Link>
        </nav>
        <div className="flex items-center gap-2">
          <Suspense fallback={<SignedOutButtons />}>
            <HeaderAccount />
          </Suspense>
        <Menu className="relative md:hidden">
          <summary className="flex size-11 cursor-pointer list-none items-center justify-center rounded-full border border-border-strong [&::-webkit-details-marker]:hidden" aria-label="Menu">
            <IconMenu2 size={22} aria-hidden />
          </summary>
          {/* No taller than the screen under the header, and scrolls inside: on a short phone the last links were cut off. */}
          <nav aria-label="Site" className="menu-in absolute right-0 top-full z-dropdown mt-2 flex max-h-[calc(100dvh-5rem)] w-72 flex-col gap-1 overflow-y-auto overscroll-contain rounded border border-border bg-surface p-2 shadow-raised">
            {SERVICES.map((s) => (
              <Link key={s.id} href={`/find?service=${s.id}`} className="flex min-h-11 items-center gap-3 rounded px-3 py-2 text-text no-underline hover:bg-surface-2">
                <ServiceIcon id={s.id} size={20} className="text-text-2" />
                {s.name}
              </Link>
            ))}
            <hr className="my-1" />
            <Link href="/#how-it-works" className="flex min-h-11 items-center rounded px-3 py-2 text-text no-underline hover:bg-surface-2">
              How it works
            </Link>
            <Link href="/blog" className="flex min-h-11 items-center rounded px-3 py-2 text-text no-underline hover:bg-surface-2">
              Guides
            </Link>
            <Link href="/for-pros" className="flex min-h-11 items-center rounded px-3 py-2 text-text no-underline hover:bg-surface-2">
              Join as a pro
            </Link>
            <Suspense fallback={<MobileSignedOutLinks />}>
              <MobileAuthLinks />
            </Suspense>
          </nav>
        </Menu>
        </div>
      </div>
    </header>
  );
}
