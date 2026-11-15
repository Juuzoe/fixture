// Request bodies read with a ceiling. No "server-only", so node:test can import it.

/**
 * A request's body as text, or null when it is larger than `maxBytes`. Next puts no limit on what a route handler
 * reads (its body limit covers server actions only), and req.text() holds the whole body in the one process that
 * serves everyone. This refuses on the declared length first, then stops reading as soon as the stream goes past it.
 */
export async function readTextCapped(req: Request, maxBytes: number): Promise<string | null> {
  const declared = Number(req.headers.get("content-length") ?? "");
  if (Number.isFinite(declared) && declared > maxBytes) return null;
  if (!req.body) return "";
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel().catch(() => undefined);
      return null;
    }
    chunks.push(value);
  }
  const all = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) {
    all.set(c, at);
    at += c.byteLength;
  }
  return new TextDecoder().decode(all);
}

/**
 * For handlers that read the body themselves (Payload's REST API): a 413 when the declared length is over the limit,
 * a 411 when a body comes with no length at all, else null to go ahead. Node frames a request by its Content-Length,
 * so a body cannot be longer than it says.
 */
export function refuseLargeBody(req: Request, maxBytes: number): Response | null {
  const length = req.headers.get("content-length");
  if (length === null) return req.headers.get("transfer-encoding") ? new Response("Length required", { status: 411 }) : null;
  const n = Number(length);
  return !Number.isFinite(n) || n > maxBytes ? new Response("Too large", { status: 413 }) : null;
}
