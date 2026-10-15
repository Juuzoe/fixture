"use client";

import { useEffect } from "react";

/** "/" focuses the search box; Escape clears it. Documented in DESIGN.md’s keyboard map. */
export function AdminSearchShortcuts() {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const typing = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable);
      const box = document.querySelector<HTMLInputElement>("input[data-search]");
      if (!box) return;
      if (e.key === "/" && !typing) {
        e.preventDefault();
        box.focus();
        box.select();
      } else if (e.key === "Escape" && target === box) {
        if (box.value) {
          box.value = "";
        } else {
          box.blur();
        }
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  return null;
}
