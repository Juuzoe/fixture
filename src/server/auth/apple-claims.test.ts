import { test } from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync, verify } from "node:crypto";
import { appleClientSecret, appleGivenName, parseAppleClaims } from "./apple-claims.ts";

const expect = { clientId: "club.fixture.web", nonce: "n1", now: 1_000_000 };
const token = (claims: object) => `h.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.s`;
const good = { iss: "https://appleid.apple.com", aud: "club.fixture.web", nonce: "n1", exp: 2_000, email: "Ada@Example.org", email_verified: "true", sub: "001.abc" };

test("accepts a valid token, with the name Apple posted beside it", () => {
  assert.deepEqual(parseAppleClaims(token(good), expect, "Ada Lovelace"), { email: "ada@example.org", name: "Ada Lovelace", sub: "001.abc", ownsAddress: false });
});

test("falls back to the address's local part when Apple sent no name", () => {
  assert.equal(parseAppleClaims(token(good), expect)?.name, "ada");
});

test("Apple vouches for the mailbox only at its own domains or a relay address", () => {
  assert.equal(parseAppleClaims(token({ ...good, email: "ada@icloud.com" }), expect)?.ownsAddress, true);
  assert.equal(parseAppleClaims(token({ ...good, email: "x1y2@privaterelay.appleid.com", is_private_email: "true" }), expect)?.ownsAddress, true);
  assert.equal(parseAppleClaims(token(good), expect)?.ownsAddress, false);
});

test("refuses the wrong issuer, audience, nonce, expiry, an unconfirmed address or no subject", () => {
  for (const bad of [{ iss: "https://accounts.google.com" }, { aud: "other" }, { nonce: "n2" }, { exp: 10 }, { email_verified: "false" }, { email: undefined }, { sub: undefined }]) {
    assert.equal(parseAppleClaims(token({ ...good, ...bad }), expect), null);
  }
  assert.equal(parseAppleClaims("nope", expect), null);
});

test("reads the name from Apple's user field and survives junk", () => {
  assert.equal(appleGivenName(JSON.stringify({ name: { firstName: "Ada", lastName: "Lovelace" } })), "Ada Lovelace");
  assert.equal(appleGivenName(JSON.stringify({ name: { firstName: "Ada" } })), "Ada");
  assert.equal(appleGivenName("not json"), "");
  assert.equal(appleGivenName(null), "");
});

test("the client secret is an ES256 token the matching public key verifies", () => {
  const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
  const pem = privateKey.export({ type: "pkcs8", format: "pem" }).toString();
  const secret = appleClientSecret({ teamId: "TEAM123456", keyId: "KEY1234567", clientId: "club.fixture.web", privateKey: pem.replace(/\n/g, "\\n"), now: 1_700_000_000_000 });
  const [head, body, signature] = secret.split(".");
  assert.deepEqual(JSON.parse(Buffer.from(head!, "base64url").toString()), { alg: "ES256", kid: "KEY1234567", typ: "JWT" });
  assert.deepEqual(JSON.parse(Buffer.from(body!, "base64url").toString()), { iss: "TEAM123456", iat: 1_700_000_000, exp: 1_700_000_300, aud: "https://appleid.apple.com", sub: "club.fixture.web" });
  assert.equal(verify("sha256", Buffer.from(`${head}.${body}`), { key: publicKey, dsaEncoding: "ieee-p1363" }, Buffer.from(signature!, "base64url")), true);
});
