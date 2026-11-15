"use client";

import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { IconChevronDown, IconLogout } from "@/components/icons";
import { Menu } from "@/components/menu";
import { openCookieChoice } from "@/features/analytics/cookie-choice";
import { firstName } from "@/lib/names";
import { signOut } from "./actions";

export type AccountLink = { href: string; label: string; hint?: string };

/**
 * The account's own places, opened from the name at the top right: a Menu, so it opens without JavaScript and closes
 * on a link, on Escape and on a click outside.
 */
export function AccountMenuClient({
  name,
  email,
  status,
  photo,
  groups,
}: {
  name: string;
  email: string;
  status?: string;
  photo?: string;
  groups: AccountLink[][];
}) {
  return (
    <Menu className="group relative">
      <summary
        className="flex h-11 cursor-pointer list-none items-center gap-2 rounded-full pl-1 pr-3 hover:bg-surface-2 [&::-webkit-details-marker]:hidden"
        aria-label={`Account menu for ${name}`}
      >
        <Avatar name={name} src={photo} size="sm" />
        <span className="hidden font-bold sm:inline">{firstName(name)}</span>
        <IconChevronDown size={16} className="text-text-2 transition-transform dur-fast group-open:rotate-180" aria-hidden />
      </summary>
      {/* On a phone it spans the screen under the header: hung from the name, which is not at the edge, it ran off the
          left of a narrow one. No taller than the screen, and scrolls inside, so Sign out is always reachable. */}
      <div className="menu-in absolute right-0 top-full z-dropdown mt-2 flex max-h-[calc(100dvh-5rem)] w-72 flex-col overflow-y-auto overscroll-contain rounded border border-border bg-surface p-2 shadow-raised max-sm:fixed max-sm:inset-x-4 max-sm:top-16 max-sm:mt-1 max-sm:w-auto">
        <div className="flex flex-col gap-0.5 px-3 py-2">
          <span className="font-bold">{name}</span>
          <span className="truncate text-xs text-muted">{email}</span>
          {status ? <span className="text-xs text-text-2">{status}</span> : null}
        </div>
        {groups.map((links, i) => (
          <nav key={i} aria-label={i === 0 ? "Your account" : undefined} className="flex flex-col border-t border-border py-1">
            {links.map((l) => (
              <Link key={l.href + l.label} href={l.href} className="flex min-h-11 flex-col justify-center rounded px-3 py-2 text-text no-underline hover:bg-surface-2 hover:no-underline">
                <span>{l.label}</span>
                {l.hint ? <span className="text-xs text-muted">{l.hint}</span> : null}
              </Link>
            ))}
          </nav>
        ))}
        <div className="flex flex-col border-t border-border pt-1">
          <button type="button" onClick={openCookieChoice} className="min-h-11 rounded px-3 py-2 text-left text-text hover:bg-surface-2">
            Cookie settings
          </button>
          <form action={signOut}>
            <button type="submit" className="flex min-h-11 w-full items-center gap-2 rounded px-3 py-2 text-left text-text hover:bg-surface-2">
              <IconLogout size={16} aria-hidden /> Sign out
            </button>
          </form>
        </div>
      </div>
    </Menu>
  );
}
