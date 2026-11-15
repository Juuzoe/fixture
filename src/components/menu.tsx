"use client";

import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";

/**
 * A native disclosure that also closes itself: on a press on any link inside it, on Escape (focus back on its
 * summary), and on a press outside. The header stays on the page while the page under it changes, so a plain
 * <details> stayed open over the page its own link had just opened. Without JavaScript it is still a working
 * <details>. The page-wide listeners are there only while it is open.
 */
export function Menu({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const el = ref.current;
      if (el && !el.contains(e.target as Node)) el.removeAttribute("open");
    };
    const onKey = (e: KeyboardEvent) => {
      const el = ref.current;
      if (e.key === "Escape" && el) {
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
