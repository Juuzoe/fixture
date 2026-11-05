import { getCleanerProfile } from "@/features/cleaners/queries";
import { currentUser } from "@/server/auth/session";
import { readPhoto } from "@/server/photos";

/**
 * A pro's photo. Anyone may see an approved pro's, as they may see the profile; until then only the pro and the admin.
 * The address carries the version (lib/photos.ts), so a public photo is cached for good and a new upload is a new address.
 */
export async function GET(_req: Request, ctx: RouteContext<"/api/photos/[id]">) {
  const { id } = await ctx.params;
  const pro = getCleanerProfile(id);
  if (!pro?.photo_version) return new Response(null, { status: 404 });
  const isPublic = pro.status === "approved";
  if (!isPublic) {
    const viewer = await currentUser();
    if (!viewer || (viewer.id !== id && viewer.role !== "admin")) return new Response(null, { status: 404 });
  }
  const bytes = await readPhoto(id);
  if (!bytes) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": isPublic ? "public, max-age=31536000, immutable" : "private, max-age=3600",
    },
  });
}
