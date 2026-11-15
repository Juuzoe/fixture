// Which inbox an address lands in. Pure, so node:test can import it.

const DOTLESS = new Set(["gmail.com", "googlemail.com"]);

/**
 * The inbox an email address delivers to, for counting how much mail one person receives: "Jo.Bloggs+fixture@gmail.com"
 * and "jobloggs@googlemail.com" are the same inbox. Lower-cased, the "+tag" dropped, and for Gmail the dots too. Used
 * only as a key for limits, never to send to.
 */
export function inboxKey(email: string): string {
  const at = email.trim().toLowerCase().lastIndexOf("@");
  if (at < 1) return email.trim().toLowerCase();
  const address = email.trim().toLowerCase();
  let local = address.slice(0, at).split("+")[0];
  let domain = address.slice(at + 1);
  if (DOTLESS.has(domain)) {
    local = local.replaceAll(".", "");
    domain = "gmail.com";
  }
  return `${local}@${domain}`;
}
