"use client";

import { useEffect, useRef, type MouseEvent, type ReactNode } from "react";

/**
 * A native disclosure that also closes itself: on a press on any link inside it, on Escape, and on a press outside.
 * The header stays on the page while the page under it changes, so a plain <details> stayed open over the page its
 * own link had just opened. Without JavaScript it is still a working <details>.
 */
export function Menu({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);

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

  function onClick(e: MouseEvent<HTMLDetailsElement>) {
    if ((e.target as HTMLElement).closest("a")) ref.current?.removeAttribute("open");
  }

  return (
    <details ref={ref} className={className} onClick={onClick}>
      {children}
    </details>
  );
}
