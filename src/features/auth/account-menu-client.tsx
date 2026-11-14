"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { Avatar } from "@/components/avatar";
import { IconChevronDown, IconLogout } from "@/components/icons";
import { openCookieChoice } from "@/features/analytics/cookie-choice";
import { signOut } from "./actions";

export type AccountLink = { href: string; label: string; hint?: string };

/**
 * The account's own places, opened from the name at the top right. A native disclosure, so it opens without JavaScript;
 * with it, it also closes on a click outside, on Escape (focus back on the name) and when a link changes the page.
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
  const ref = useRef<HTMLDetailsElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    ref.current?.removeAttribute("open");
  }, [pathname]);

  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      const el = ref.current;
      if (el?.open && !el.contains(e.target as Node)) el.removeAttribute("open");
    };
    const onKey = (e: KeyboardEvent) => {
      const el = ref.current;
      if (e.key === "Escape" && el?.open) {
        el.removeAttribute("open");
        el.querySelector("summary")?.focus();
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const first = name.split(" ")[0] ?? name;
  return (
    <details ref={ref} className="group relative">
      <summary
        className="flex h-11 cursor-pointer list-none items-center gap-2 rounded-full pl-1 pr-3 hover:bg-surface-2 [&::-webkit-details-marker]:hidden"
        aria-label={`Account menu for ${name}`}
      >
        <Avatar name={name} src={photo} size="sm" />
        <span className="hidden font-bold sm:inline">{first}</span>
        <IconChevronDown size={16} className="text-text-2 transition-transform dur-fast group-open:rotate-180" aria-hidden />
      </summary>
      <div className="menu-in absolute right-0 top-full z-dropdown mt-2 flex w-72 flex-col rounded border border-border bg-surface p-2 shadow-raised">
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
    </details>
  );
}
