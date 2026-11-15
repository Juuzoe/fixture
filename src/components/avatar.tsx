import Image from "next/image";
import { cn } from "@/lib/cn";

const SIZES = { sm: "size-8 text-xs", md: "size-12 text-lg", lg: "size-16 text-2xl", xl: "size-24 text-3xl" } as const;
const PIXELS = { sm: 32, md: 48, lg: 64, xl: 96 } as const;

/** The pro's photo when they have one (lib/photos.ts), otherwise their initials in a circle. Never an egg icon. */
export function Avatar({ name, src, size = "md", className }: { name: string; src?: string; size?: keyof typeof SIZES; className?: string }) {
  if (src) {
    // Already a 640-pixel WebP made at upload, and private until the pro is approved, so the image optimiser is skipped.
    return <Image src={src} alt="" aria-hidden width={PIXELS[size]} height={PIXELS[size]} unoptimized className={cn("shrink-0 rounded-full bg-surface-3 object-cover", SIZES[size], className)} />;
  }
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
  return (
    // The initials are drawn by CSS, not written as text: beside a name they are a picture of it, and as text they
    // counted as part of a button's visible label ("PC Priya") that its name then had to repeat.
    <span
      aria-hidden
      data-initials={initials}
      className={cn(
        "inline-flex shrink-0 select-none items-center justify-center rounded-full bg-surface-3 font-display font-bold text-text-2 before:content-[attr(data-initials)]",
        SIZES[size],
        className,
      )}
    />
  );
}
