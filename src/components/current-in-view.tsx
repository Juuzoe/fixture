"use client";

import { useEffect, useRef } from "react";

/**
 * For a strip of tabs that scrolls sideways on a phone: brings the current one (aria-current="page") to the middle of
 * the strip, without moving the page. Put it beside the list, inside the element that holds it. Without it a phone
 * opened Find a pro for window cleaning with that tab off the screen, and nothing on it said which service was showing.
 * `watch` is whatever decides the current tab (the path, the service): it scrolls again when that changes.
 */
export function CurrentInView({ watch }: { watch: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const root = ref.current?.parentElement;
    // A tab the keyboard lands on is brought into the strip too, sideways only.
    const onFocus = (e: FocusEvent) => (e.target as HTMLElement).scrollIntoView?.({ inline: "nearest", block: "nearest" });
    root?.addEventListener("focusin", onFocus);
    const stop = () => root?.removeEventListener("focusin", onFocus);
    const current = root?.querySelector<HTMLElement>('[aria-current="page"]');
    // The nearest ancestor that actually scrolls sideways; none on a wide screen, and then there is nothing to do.
    // A list wider than its box is not it unless it is also allowed to scroll: its wrapper is.
    const scrolls = (el: HTMLElement) => el.scrollWidth > el.clientWidth && /auto|scroll/.test(getComputedStyle(el).overflowX);
    let strip = current?.parentElement ?? null;
    while (strip && !scrolls(strip)) strip = strip.parentElement;
    if (!current || !strip || strip === document.body || strip === document.documentElement) return stop;
    const left = current.getBoundingClientRect().left - strip.getBoundingClientRect().left + strip.scrollLeft;
    strip.scrollTo({ left: Math.max(0, left - (strip.clientWidth - current.offsetWidth) / 2), behavior: "instant" });
    return stop;
  }, [watch]);
  return <span ref={ref} hidden />;
}
