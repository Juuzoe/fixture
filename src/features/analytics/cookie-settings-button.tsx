"use client";

import { cn } from "@/lib/cn";
import { openCookieChoice } from "./cookie-choice";

/** Opens the cookie question again, wherever a page offers to change the answer. Looks like a link. */
export function CookieSettingsButton({ className, children = "Cookie settings" }: { className?: string; children?: React.ReactNode }) {
  return (
    <button type="button" onClick={openCookieChoice} className={cn("min-h-6 cursor-pointer text-left underline underline-offset-2 [text-box:normal]", className)}>
      {children}
    </button>
  );
}
