import Link from "next/link";
import { cn } from "@/lib/cn";
import { BRAND } from "@/lib/brand";

/** The Bostin tick. One hand-set path: a short left stroke and a heavier right stroke, like a pen that pressed harder on the way up. */
export function Tick({ size = 24, className, title }: { size?: number; className?: string; title?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden={title ? undefined : true}
      role={title ? "img" : undefined}
      className={className}
    >
      {title ? <title>{title}</title> : null}
      <path d="M4.5 12.8 9.4 17.6" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M9.4 17.6 20 5.6" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" />
    </svg>
  );
}

/** The mark in its square, used wherever the brand appears. */
export function Mark({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <span
      className={cn("inline-flex shrink-0 items-center justify-center rounded bg-accent text-accent-fg", className)}
      style={{ width: size, height: size }}
      aria-hidden
    >
      <Tick size={Math.round(size * 0.72)} />
    </span>
  );
}

export function Wordmark({ href = "/", size = "md" }: { href?: string; size?: "md" | "lg" }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2 font-display font-bold text-text no-underline hover:no-underline">
      <Mark size={size === "lg" ? 36 : 28} />
      <span className={size === "lg" ? "text-2xl" : "text-lg"}>{BRAND.name}</span>
    </Link>
  );
}
