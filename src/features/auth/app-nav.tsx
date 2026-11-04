"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

export type NavItem = { href: string; label: string };

/** The role’s own nouns, with the active one underlined in the accent. */
export function NavLinks({ items, className }: { items: NavItem[]; className?: string }) {
  const pathname = usePathname();
  return (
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
                "inline-flex h-11 items-center whitespace-nowrap border-b-2 px-2 text-xs text-text no-underline transition-colors dur-fast hover:no-underline md:px-3 md:text-base",
                active ? "border-accent font-bold" : "border-transparent hover:bg-surface-2",
              )}
            >
              {it.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
