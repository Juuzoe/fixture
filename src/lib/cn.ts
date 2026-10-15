/** Joins class names, dropping falsy entries. Enough for this app; clsx is not needed. */
export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}
