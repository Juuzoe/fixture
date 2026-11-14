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

/** A 24-megapixel phone photo, with room to spare. Anything larger is refused before it is decoded. */
const MAX_PIXELS = 25_000_000;
const PHOTO_FORMATS: readonly string[] = ["jpeg", "png", "webp"];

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
  // sharp also reads SVG, GIF, TIFF and more. Only the three kinds the form offers are decoded, whatever type the
  // upload claimed to be: the format comes from the file's own first bytes.
  const { format } = await sharp(bytes, { limitInputPixels: MAX_PIXELS }).metadata();
  if (!format || !PHOTO_FORMATS.includes(format)) throw new Error("Not a JPEG, PNG or WebP image");
  await sharp(bytes, { failOn: "error", limitInputPixels: MAX_PIXELS })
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
