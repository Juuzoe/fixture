import { test } from "node:test";
import assert from "node:assert/strict";
import { parseGoogleClaims } from "./google-claims.ts";

const expect = { clientId: "cid", nonce: "n1", now: 1_000_000 };
const token = (claims: object) => `h.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.s`;
const good = { iss: "https://accounts.google.com", aud: "cid", nonce: "n1", exp: 2_000, email: "a@b.co", email_verified: true, name: "Ada L", sub: "g-123" };

test("accepts a valid token", () => {
  assert.deepEqual(parseGoogleClaims(token(good), expect), { email: "a@b.co", name: "Ada L", sub: "g-123", ownsAddress: false });
});

test("falls back to the address's local part when there is no name", () => {
  assert.equal(parseGoogleClaims(token({ ...good, name: undefined }), expect)?.name, "a");
});

test("refuses the wrong issuer, audience, nonce, expiry or an unconfirmed address", () => {
  for (const bad of [{ iss: "https://evil.example" }, { aud: "other" }, { nonce: "n2" }, { exp: 10 }, { email_verified: false }, { email: undefined }, { sub: undefined }]) {
    assert.equal(parseGoogleClaims(token({ ...good, ...bad }), expect), null);
  }
});

test("refuses junk", () => {
  assert.equal(parseGoogleClaims("nope", expect), null);
  assert.equal(parseGoogleClaims("a.!!!.c", expect), null);
});

test("Google vouches for the mailbox only at gmail.com or a Workspace domain", () => {
  assert.equal(parseGoogleClaims(token({ ...good, email: "Ada@Gmail.com" }), expect)?.ownsAddress, true);
  assert.equal(parseGoogleClaims(token({ ...good, hd: "b.co" }), expect)?.ownsAddress, true);
  assert.equal(parseGoogleClaims(token(good), expect)?.ownsAddress, false);
});

test("a Workspace domain vouches only for addresses on that domain", () => {
  assert.equal(parseGoogleClaims(token({ ...good, hd: "other.co" }), expect)?.ownsAddress, false);
  assert.equal(parseGoogleClaims(token({ ...good, email: "a@B.co", hd: "B.CO" }), expect)?.ownsAddress, true);
});
