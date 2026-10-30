/** "Deborah Instone" as "Deborah I.": how a pro is named to someone who is not signed in. */
export function shortName(full: string): string {
  const [first, ...rest] = full.trim().split(/\s+/);
  const last = rest.at(-1);
  return last ? `${first} ${last.charAt(0).toUpperCase()}.` : (first ?? "");
}
