import { cn } from "@/lib/cn";

/** Initials in a circle, the way the pro cards show people. No photos in v1, and no egg icon either. */
export function Avatar({ name, size = "md", className }: { name: string; size?: "sm" | "md" | "lg"; className?: string }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
  const sizes = { sm: "size-8 text-xs", md: "size-12 text-lg", lg: "size-16 text-2xl" };
  return (
    <span
      aria-hidden
      className={cn("inline-flex shrink-0 select-none items-center justify-center rounded-full bg-surface-3 font-display font-bold text-text-2", sizes[size], className)}
    >
      {initials}
    </span>
  );
}
