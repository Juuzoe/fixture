"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Button } from "./button";
import { IconX } from "./icons";

/** Native <dialog>: focus trap, top layer, Escape and inert background come from the platform. */
export function Dialog({
  open,
  onClose,
  title,
  children,
  dismissible = true,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  dismissible?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className={cn(
        "m-auto w-[min(100%-2rem,32rem)] overscroll-contain rounded bg-surface p-0 text-text shadow-overlay backdrop:bg-text/45",
        className,
      )}
      onClose={onClose}
      onCancel={(e) => {
        if (!dismissible) e.preventDefault();
      }}
      onClick={(e) => {
        if (dismissible && e.target === ref.current) ref.current?.close();
      }}
    >
      <div className="flex flex-col gap-4 p-6">
        <div className="flex items-start justify-between gap-4">
          <h2 id={titleId} className="text-xl" tabIndex={-1}>
            {title}
          </h2>
          {dismissible ? (
            <Button variant="ghost" size="sm" aria-label="Close" onClick={() => ref.current?.close()} icon={<IconX size={18} />} />
          ) : null}
        </div>
        {children}
      </div>
    </dialog>
  );
}
