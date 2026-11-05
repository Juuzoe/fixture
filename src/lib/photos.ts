/** Where a pro's photo is served. The version is in the address, so each upload is a new address a browser keeps for good. */
export function photoUrl(userId: string, version: number | null | undefined): string | undefined {
  return version ? `/api/photos/${userId}?v=${version}` : undefined;
}

/** What the upload accepts. Phones hand over JPEG even for HEIC photos when the input asks for images. */
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const PHOTO_MAX_BYTES = 10 * 1024 * 1024;
