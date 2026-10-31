import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type Shape = "table" | "tiles" | "text" | "form" | "shell";

/** Skeletons take the shape of what is coming, at its real dimensions, and appear only after 200ms. */
export function Skeleton({ shape, rows = 6, className }: { shape: Shape; rows?: number; className?: string }) {
  const r = Array.from({ length: rows }, (_, i) => i);
  return (
    <div className={cn("skeleton-in", className)} role="status" aria-label="Loading">
      {shape === "table" ? (
        <div className="rounded border border-border bg-surface">
          <div className="row-h bg-surface-2" />
          {r.map((i) => (
            <div key={i} className="row-h flex items-center gap-4 border-t border-border px-3">
              <Block w="w-1/4" />
              <Block w="w-1/6" />
              <Block w="w-1/5" />
              <Block w="w-1/12 ml-auto" />
            </div>
          ))}
        </div>
      ) : null}
      {shape === "tiles" ? (
        <div className="grid gap-4 md:grid-cols-2">
          {r.map((i) => (
            <div key={i} className="flex flex-col gap-3 rounded border border-border bg-surface p-4">
              <div className="flex items-center gap-3">
                <div className="size-12 rounded bg-surface-2" />
                <div className="flex flex-1 flex-col gap-2">
                  <Block w="w-1/2" />
                  <Block w="w-1/3" />
                </div>
              </div>
              <Block w="w-full" />
              <Block w="w-2/3" />
              <div className="mt-2 h-11 w-40 rounded bg-surface-2" />
            </div>
          ))}
        </div>
      ) : null}
      {shape === "text" ? (
        <div className="flex flex-col gap-3">
          {r.map((i) => (
            <Block key={i} w={i % 3 === 2 ? "w-2/3" : "w-full"} />
          ))}
        </div>
      ) : null}
      {shape === "form" ? (
        <div className="flex max-w-xl flex-col gap-6">
          {r.map((i) => (
            <div key={i} className="flex flex-col gap-2">
              <Block w="w-1/4" />
              <div className="control-h w-full rounded bg-surface-2" />
            </div>
          ))}
          <div className="h-11 w-40 rounded bg-surface-2" />
        </div>
      ) : null}
      {shape === "shell" ? (
        <div className="flex flex-col gap-6">
          <Block w="w-1/3" h="h-8" />
          <Block w="w-2/3" />
          <div className="rounded border border-border bg-surface p-4">
            <Block w="w-1/2" />
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Block({ w, h = "h-4" }: { w: string; h?: string }) {
  return <Bone className={cn(w, h)} />;
}

/**
 * The frame for a skeleton laid out as one particular page: it waits the same 200ms and announces loading the same
 * way as the shapes above, so a page whose shape is its own does not have to fake one of them.
 */
export function SkeletonFrame({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("skeleton-in", className)} role="status" aria-label="Loading">
      {children}
    </div>
  );
}

/**
 * One grey block, sized by the caller to the thing it stands in for: text and panels, an avatar, or a button. In the
 * avatar and chip grey: the lighter surface-2 all but vanishes on white, and on a phone in daylight it does.
 */
export function Bone({ className, shape = "block" }: { className?: string; shape?: "block" | "circle" | "pill" }) {
  return <div className={cn("bg-surface-3", shape === "block" ? "rounded" : "rounded-full", className)} />;
}
