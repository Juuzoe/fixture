"use client";

import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";

/**
 * A native disclosure that also closes itself: on a press on any link inside it, on Escape, on a press outside, and
 * when the keyboard's focus moves out of it. The header stays on the page while the page under it changes, so a plain
 * <details> stayed open over the page its own link had just opened, and over whatever was tabbed to next. Without
 * JavaScript it is still a working <details>. The page-wide listeners are there only while it is open.
 */
export function Menu({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!open || !el) return;
    const onDown = (e: PointerEvent) => {
      if (!el.contains(e.target as Node)) el.removeAttribute("open");
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      // Focus goes back to the menu's own button only when it was inside the menu: Escape pressed elsewhere on the
      // page closes the menu and leaves the person where they were.
      const inside = el.contains(document.activeElement);
      el.removeAttribute("open");
      if (inside) el.querySelector("summary")?.focus();
    };
    // Tabbed past the last item, or focus sent elsewhere (the cookie choice): the menu closes behind it.
    const onFocusOut = (e: FocusEvent) => {
      const next = e.relatedTarget as Node | null;
      if (next && !el.contains(next)) el.removeAttribute("open");
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    el.addEventListener("focusout", onFocusOut);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
      el.removeEventListener("focusout", onFocusOut);
    };
  }, [open]);

  function onClick(e: MouseEvent<HTMLDetailsElement>) {
    if ((e.target as HTMLElement).closest("a")) ref.current?.removeAttribute("open");
  }

  return (
    <details ref={ref} className={className} onClick={onClick} onToggle={(e) => setOpen(e.currentTarget.open)}>
      {children}
    </details>
  );
}
