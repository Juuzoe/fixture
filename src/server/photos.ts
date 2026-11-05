import "server-only";
import { mkdirSync, renameSync, rmSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import sharp from "sharp";
import { env } from "./env";

/** Photos live next to the database, so the nightly backup of its folder takes them too. */
function photosDir(): string {
  const dir = join(dirname(resolve(/* turbopackIgnore: true */ env.DATABASE_PATH)), "photos");
  mkdirSync(dir, { recursive: true });
  return dir;
}

function photoPath(userId: string): string {
  if (!/^[a-z0-9]+$/i.test(userId)) throw new Error("Bad user id");
  return join(photosDir(), `${userId}.webp`);
}

/**
 * One square photo per pro, 640 pixels, cropped around the face or the busiest part of the picture, turned the way the
 * camera held it, and stripped of its metadata (GPS included). Throws when the bytes are not an image sharp can read.
 */
export async function storePhoto(userId: string, bytes: Buffer): Promise<void> {
  const out = photoPath(userId);
  const tmp = `${out}.${process.pid}.tmp`;
  await sharp(bytes, { failOn: "error", limitInputPixels: 50_000_000 })
    .rotate()
    .resize(640, 640, { fit: "cover", position: sharp.strategy.attention })
    .webp({ quality: 82 })
    .toFile(tmp);
  renameSync(tmp, out);
}

export function deletePhoto(userId: string): void {
  rmSync(photoPath(userId), { force: true });
}

export async function readPhoto(userId: string): Promise<Buffer | null> {
  try {
    return await readFile(photoPath(userId));
  } catch {
    return null;
  }
}
