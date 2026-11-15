/**
 * A name from Google or Apple, held to the rule a name typed at sign-up meets (letters, marks, spaces and . ' ’ -),
 * because names go into emails to other people as written: anything else, line breaks and links included, becomes a
 * space. Falls back to the letters of the address's local part, then to "Friend".
 */
export function personName(raw: string, email = ""): string {
  const clean = (s: string) =>
    s
      .normalize("NFC")
      .replace(/[^\p{L}\p{M} .'’-]/gu, " ")
      .replace(/\s+/g, " ")
      .trim()
      .replace(/^[^\p{L}]+/u, "")
      .slice(0, 80)
      .trim();
  return clean(raw).length >= 2 ? clean(raw) : clean(email.split("@")[0] ?? "").length >= 2 ? clean(email.split("@")[0] ?? "") : "Friend";
}

/** "Deborah Instone" as "Deborah I.": how a pro is named to someone who is not signed in. */
export function shortName(full: string): string {
  const [first, ...rest] = full.trim().split(/\s+/);
  const last = rest.at(-1);
  return last ? `${first} ${last.charAt(0).toUpperCase()}.` : (first ?? "");
}
