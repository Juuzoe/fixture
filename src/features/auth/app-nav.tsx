"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CurrentInView } from "@/components/current-in-view";
import { cn } from "@/lib/cn";

export type NavItem = { href: string; label: string };

/** The role’s own nouns, with the active one underlined in ochre. */
export function NavLinks({ items, className }: { items: NavItem[]; className?: string }) {
  const pathname = usePathname();
  return (
    <>
    <CurrentInView watch={pathname} />
    <ul className={cn("flex items-center md:gap-1", className)}>
      {items.map((it) => {
        const active = pathname === it.href || (it.href !== "/home" && it.href !== "/admin" && pathname.startsWith(it.href + "/")) || (it.href === "/admin" && pathname === "/admin");
        return (
          <li key={it.href}>
            <Link
              href={it.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                // Smaller on phones, so a household's four labels fit one row at 360px without wrapping.
                // Ring inside the link: on a phone the strip scrolls and clips what is drawn outside it.
                "inline-flex h-11 items-center whitespace-nowrap border-b-2 px-2 text-xs text-text no-underline transition-colors dur-fast hover:no-underline focus-visible:-outline-offset-2 md:px-3 md:text-base",
                // Ochre, not marigold: the line marks the current page, and marigold on white is 1.3:1.
                active ? "border-accent-ink font-bold" : "border-transparent hover:bg-surface-2",
              )}
            >
              {it.label}
            </Link>
          </li>
        );
      })}
    </ul>
    </>
  );
}
