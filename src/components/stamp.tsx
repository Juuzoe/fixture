import { cn } from "@/lib/cn";

/** The hallmark punch, used as a stamp: something the person running the service checked with their own eyes. */
export function Stamp({ children = "Vetted", className, title }: { children?: React.ReactNode; className?: string; title?: string }) {
  return (
    <span title={title} className={cn("punch inline-flex items-center bg-text px-2.5 py-1 text-xs font-bold uppercase tracking-label text-bg", className)}>
      {children}
    </span>
  );
}
