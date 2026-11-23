// Plain Node crypto so scripts/seed.ts can import it. scrypt is a standard KDF; nothing here is hand-rolled.
import { randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number, opts: object) => Promise<Buffer>;

const N = 131072;
const R = 8;
const P = 1;
const KEYLEN = 64;
// scrypt needs about 128 * N * r bytes (128 MiB at these settings), so the cap sits above that.
const MAXMEM = 256 * 1024 * 1024;

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scrypt(password, salt, KEYLEN, { N, r: R, p: P, maxmem: MAXMEM });
  return ["scrypt", N, R, P, salt.toString("base64"), key.toString("base64")].join("$");
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [algo, n, r, p, saltB64, keyB64] = stored.split("$");
  if (algo !== "scrypt" || !saltB64 || !keyB64) return false;
  const expected = Buffer.from(keyB64, "base64");
  const key = await scrypt(password, Buffer.from(saltB64, "base64"), expected.length, {
    N: Number(n),
    r: Number(r),
    p: Number(p),
    maxmem: MAXMEM,
  });
  return key.length === expected.length && timingSafeEqual(key, expected);
}

/** True when a scrypt hash was made with weaker N, r or p than hashPassword uses now. */
export function needsRehash(stored: string): boolean {
  const [algo, n, r, p] = stored.split("$");
  if (algo !== "scrypt") return false;
  return Number(n) < N || Number(r) < R || Number(p) < P;
}
