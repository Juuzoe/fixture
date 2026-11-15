"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * A bar fixed to the bottom of a phone screen. It steps aside while the element it leads to (`watch`) is on screen, so
 * it never covers the form it points at, nor the keyboard typing into it. Without JavaScript it simply stays.
 * While it shows it publishes its height as --bottom-bar, so nothing that takes focus is scrolled to sit under it
 * (globals.css), and it sits above the cookie choice, which publishes its own.
 */
export function StickyBar({ watch, children }: { watch: string; children: ReactNode }) {
  const [away, setAway] = useState(false);
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const target = document.getElementById(watch);
    if (!target) return;
    const io = new IntersectionObserver(([entry]) => setAway(Boolean(entry?.isIntersecting)));
    io.observe(target);
    return () => io.disconnect();
  }, [watch]);
  useEffect(() => {
    const el = bar.current;
    if (away || !el) return;
    // 0 on a wide screen, where the bar is not drawn.
    const publish = () => document.documentElement.style.setProperty("--bottom-bar", `${el.offsetHeight}px`);
    publish();
    const ro = new ResizeObserver(publish);
    ro.observe(el);
    return () => {
      ro.disconnect();
      document.documentElement.style.removeProperty("--bottom-bar");
    };
  }, [away]);
  return (
    <div
      ref={bar}
      inert={away}
      className={cn(
        "safe-pb fixed inset-x-0 bottom-[var(--cookie-bar,0px)] z-sticky border-t border-border bg-bg px-4 pt-3 transition-[transform,opacity] dur ease-out lg:hidden",
        away && "translate-y-full opacity-0",
      )}
    >
      {children}
    </div>
  );
}
