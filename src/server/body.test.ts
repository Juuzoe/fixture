import { test } from "node:test";
import assert from "node:assert/strict";
import { readTextCapped, refuseLargeBody } from "./body.ts";

/** A body that counts how much of it was read: chunks of 64 KiB, up to `total` bytes. */
function counted(total: number) {
  let pulled = 0;
  const stream = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (pulled >= total) return controller.close();
      const n = Math.min(65536, total - pulled);
      pulled += n;
      controller.enqueue(new Uint8Array(n).fill(97));
    },
  });
  return { stream, pulled: () => pulled };
}

test("a body within the limit is read whole", async () => {
  const req = new Request("http://x/", { method: "POST", body: '{"path":"/"}' });
  assert.equal(await readTextCapped(req, 4096), '{"path":"/"}');
});

test("a declared length over the limit is refused before reading", async () => {
  const req = new Request("http://x/", { method: "POST", body: "x".repeat(10), headers: { "content-length": "999999" } });
  assert.equal(await readTextCapped(req, 4096), null);
});

test("a stream with no length stops being read just past the limit", async () => {
  const body = counted(8 * 1024 * 1024);
  const req = new Request("http://x/", { method: "POST", body: body.stream, duplex: "half" } as RequestInit);
  assert.equal(await readTextCapped(req, 4096), null);
  assert.ok(body.pulled() <= 4096 + 2 * 65536, `pulled ${body.pulled()}`);
});

test("Payload's routes refuse a declared length over the limit, and a body with no length", () => {
  const big = new Request("http://x/", { method: "POST", headers: { "content-length": String(3 * 1024 * 1024) } });
  assert.equal(refuseLargeBody(big, 2 * 1024 * 1024)?.status, 413);
  const chunked = new Request("http://x/", { method: "POST", headers: { "transfer-encoding": "chunked" } });
  assert.equal(refuseLargeBody(chunked, 2 * 1024 * 1024)?.status, 411);
  const small = new Request("http://x/", { method: "POST", headers: { "content-length": "120" } });
  assert.equal(refuseLargeBody(small, 2 * 1024 * 1024), null);
});
