import { randomBytes } from "node:crypto";

const ALPHABET = "23456789abcdefghjkmnpqrstuvwxyz";

/** Short, URL-safe, unambiguous ids (no 0/O/1/l). 12 chars from a 31-symbol alphabet is about 60 bits. */
export function newId(len = 12): string {
  const bytes = randomBytes(len);
  let out = "";
  for (let i = 0; i < len; i++) out += ALPHABET[bytes[i] % ALPHABET.length];
  return out;
}

export function nowIso(): string {
  return new Date().toISOString();
}
