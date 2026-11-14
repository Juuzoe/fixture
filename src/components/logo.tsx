import Link from "next/link";
import { BRAND } from "@/lib/brand";
import { cn } from "@/lib/cn";
import { LOCKUP, MONO, WORD } from "./logo-paths";

type Tone = "marigold" | "ink";

/** The hallmark: an F in a maker's-mark punch. Marigold with an ink F by default; ink with a paper F in one colour. */
export function Monogram({ size = 28, tone = "marigold", title, className }: { size?: number; tone?: Tone; title?: string; className?: string }) {
  return (
    <svg
      viewBox={`0 0 ${MONO.size} ${MONO.size}`}
      width={size}
      height={size}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      className={cn("shrink-0", className)}
    >
      <path d={MONO.punch} fill={tone === "marigold" ? "var(--accent)" : "currentColor"} />
      <path d={MONO.f} fill={tone === "marigold" ? "var(--accent-fg)" : "var(--bg)"} />
    </svg>
  );
}

/** The word alone, in currentColor, sized by its cap height. */
export function Wordmark({ capHeight = 18, className }: { capHeight?: number; className?: string }) {
  const k = capHeight / WORD.capHeight;
  return (
    <svg
      viewBox={`0 ${WORD.top} ${WORD.width} ${WORD.height}`}
      width={Math.round(WORD.width * k)}
      height={Math.round(WORD.height * k)}
      role="img"
      aria-label={BRAND.name}
      className={cn("shrink-0", className)}
    >
      <path d={WORD.d} fill="currentColor" />
    </svg>
  );
}

/** Mark and word together. The mark is 1.2 times the cap height and sits on the cap middle. */
export function Lockup({ capHeight = 18, className }: { capHeight?: number; className?: string }) {
  const h = LOCKUP.bottom - LOCKUP.top;
  const k = capHeight / WORD.capHeight;
  const s = LOCKUP.markSize / MONO.size;
  return (
    <svg
      viewBox={`0 ${LOCKUP.top} ${LOCKUP.width} ${h}`}
      width={Math.round(LOCKUP.width * k)}
      height={Math.round(h * k)}
      aria-hidden
      className={cn("shrink-0", className)}
    >
      <g transform={`translate(0 ${LOCKUP.markY}) scale(${s})`}>
        <path d={MONO.punch} fill="var(--accent)" />
        <path d={MONO.f} fill="var(--accent-fg)" />
      </g>
      <path d={WORD.d} transform={`translate(${LOCKUP.wordX} 0)`} fill="currentColor" />
    </svg>
  );
}

/** The logo as a link home. */
export function Logo({ href = "/", capHeight = 18, className }: { href?: string; capHeight?: number; className?: string }) {
  return (
    <Link href={href} aria-label={`${BRAND.name}, home`} className={cn("inline-flex min-h-11 items-center text-text no-underline hover:no-underline", className)}>
      <Lockup capHeight={capHeight} />
    </Link>
  );
}
