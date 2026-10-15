"use client";

import { useEffect } from "react";

/** After a failed submit the server re-renders the form with errors; move focus to the first invalid field so the keyboard user lands on it. */
export function useFocusFirstError(fieldErrors: Partial<Record<string, string>> | undefined, formRef?: React.RefObject<HTMLFormElement | null>) {
  useEffect(() => {
    if (!fieldErrors || Object.keys(fieldErrors).length === 0) return;
    const root: ParentNode = formRef?.current ?? document;
    const first = root.querySelector<HTMLElement>('[aria-invalid="true"], [role="alert"]');
    if (!first) return;
    if (first.matches("input, select, textarea")) first.focus();
    else {
      first.setAttribute("tabindex", "-1");
      first.focus();
    }
  }, [fieldErrors, formRef]);
}
