import config from "@payload-config";
import "@payloadcms/next/css";
import { REST_DELETE, REST_GET, REST_OPTIONS, REST_PATCH, REST_POST, REST_PUT } from "@payloadcms/next/routes";
import { refuseLargeBody } from "@/server/body";
import { isResettingDemo } from "@/server/env";

/**
 * Payload reads a JSON body whole before it checks who is asking, so a body is refused on its declared size first:
 * 2 MB for JSON, 25 MB for an upload (Payload's own limit is 20 MB a file). The site's own routes under /api (health,
 * events, photos, Stripe) win over this.
 */
function capped<A extends [Request, ...unknown[]]>(handler: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    // The read-only demo only reads its content store: Payload's sign-in and every change to it are closed.
    if (isResettingDemo) return new Response(null, { status: 404 });
    const multipart = args[0].headers.get("content-type")?.startsWith("multipart/form-data");
    return refuseLargeBody(args[0], (multipart ? 25 : 2) * 1024 * 1024) ?? handler(...args);
  };
}

export const GET = REST_GET(config);
export const POST = capped(REST_POST(config));
export const DELETE = capped(REST_DELETE(config));
export const PATCH = capped(REST_PATCH(config));
export const PUT = capped(REST_PUT(config));
export const OPTIONS = REST_OPTIONS(config);
