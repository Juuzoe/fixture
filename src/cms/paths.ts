import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { dirname, join, resolve } from "node:path";

/**
 * Payload keeps its own database (cms.db) and its uploads (media/) in the folder of the app's database, so one backup of
 * that folder (deploy/README.md) takes the app, the content and the pros' photos together.
 */
export function cmsDataDir(): string {
  const dir = dirname(resolve(/* turbopackIgnore: true */ process.env.DATABASE_PATH ?? "./data/app.db"));
  mkdirSync(dir, { recursive: true });
  return dir;
}

/**
 * PAYLOAD_SECRET when set; otherwise a random one made once and kept beside the database. Admins sign in through the
 * site's own session (cms/auth.ts), so the secret only signs Payload's internal tokens and nothing breaks if it changes.
 */
export function payloadSecret(): string {
  if (process.env.PAYLOAD_SECRET) return process.env.PAYLOAD_SECRET;
  const file = join(cmsDataDir(), "payload-secret");
  try {
    return readFileSync(file, "utf8").trim();
  } catch {
    const secret = randomBytes(32).toString("hex");
    writeFileSync(file, secret, { mode: 0o600 });
    return secret;
  }
}
