"use client";

import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * A bar fixed to the bottom of a phone screen. It steps aside while the element it leads to (`watch`) is on screen, so
 * it never covers the form it points at, nor the keyboard typing into it. Without JavaScript it simply stays.
 */
export function StickyBar({ watch, children }: { watch: string; children: ReactNode }) {
  const [away, setAway] = useState(false);
  useEffect(() => {
    const target = document.getElementById(watch);
    if (!target) return;
    const io = new IntersectionObserver(([entry]) => setAway(Boolean(entry?.isIntersecting)));
    io.observe(target);
    return () => io.disconnect();
  }, [watch]);
  return (
    <div
      inert={away}
      className={cn(
        "safe-pb fixed inset-x-0 bottom-0 z-sticky border-t border-border bg-bg px-4 pt-3 transition-[transform,opacity] dur ease-out lg:hidden",
        away && "translate-y-full opacity-0",
      )}
    >
      {children}
    </div>
  );
}
