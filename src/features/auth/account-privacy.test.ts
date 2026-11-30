// No account form may say which addresses are registered. Each flow is run twice, for an address with an account and
// one without, and the answers compared. The record is research/account-enumeration-2026-11-30.md.
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { scryptSync } from "node:crypto";
import { all, ask, cleanUp, freshIp, load, median, one, run, seen, submit, type Answer } from "../../testing/flow-harness.ts";

const { signIn, signUp, requestPasswordReset, resendConfirmLink, resetPassword, confirmEmail } = await load<typeof import("./actions")>("features/auth/actions.ts");
const { joinWaitlist } = await load<typeof import("../households/actions")>("features/households/actions.ts");
const { createUser, markEmailVerified, NO_PASSWORD } = await load<typeof import("../../server/auth/users")>("server/auth/users.ts");
const { hashPassword } = await load<typeof import("../../server/auth/password")>("server/auth/password.ts");
const { issueVerifyToken } = await load<typeof import("../../server/auth/verify")>("server/auth/verify.ts");
const google = await load<typeof import("../../app/api/auth/google/callback/route")>("app/api/auth/google/callback/route.ts");
const apple = await load<typeof import("../../app/api/auth/apple/callback/route")>("app/api/auth/apple/callback/route.ts");
const googleStart = await load<typeof import("../../app/api/auth/google/start/route")>("app/api/auth/google/start/route.ts");
const appleStart = await load<typeof import("../../app/api/auth/apple/start/route")>("app/api/auth/apple/start/route.ts");

after(cleanUp);

const PASSWORD = "fixture-test-2026";
const HASH = await hashPassword(PASSWORD);
let n = 0;
const address = (word: string) => `${word}.${++n}@fixture.local`;

/** An account in the test database, at an address of its own unless one is given. */
function account(passwordHash = HASH, email = address("registered")) {
  const user = createUser({ email, passwordHash, role: "household", name: "Ada Testwood", phone: "07700 900000", household: { postcode: "B15 2TT", district: "B15" } });
  return user;
}

/** A hash as made before the cost was raised (N=16384). */
function weakHash(): string {
  const salt = Buffer.alloc(16, 7);
  return ["scrypt", 16384, 8, 1, salt.toString("base64"), scryptSync(PASSWORD, salt, 64, { N: 16384, r: 8, p: 1 }).toString("base64")].join("$");
}

const TOO_MANY = "Too many attempts. Wait a few minutes and try again.";
const error = (a: Answer) => (a.state as { error?: string } | null)?.error;
const emailsTo = (email: string) => all<{ kind: string }>("SELECT kind FROM email_outbox WHERE to_email = ?", email).map((r) => r.kind);

/** Interleaved, so a busy machine slows every kind alike; the medians may differ by half and ten milliseconds. */
async function assertAlike(kinds: Record<string, () => Promise<Answer>>, rounds: number): Promise<void> {
  const times = new Map(Object.keys(kinds).map((k) => [k, [] as number[]]));
  for (let i = 0; i < rounds; i++) for (const [k, go] of Object.entries(kinds)) times.get(k)!.push((await go()).ms);
  const medians = [...times].map(([k, t]) => [k, median(t)] as const);
  const slowest = Math.max(...medians.map(([, ms]) => ms));
  const fastest = Math.min(...medians.map(([, ms]) => ms));
  assert.ok(slowest <= fastest * 1.5 + 10, `answers take different times: ${medians.map(([k, ms]) => `${k} ${ms.toFixed(1)} ms`).join(", ")}`);
}

// Sign-in

const wrong = (email: string, ip?: string) => submit(signIn, { email, password: "not-the-password", next: "" }, { ip });

test("sign-in: a wrong password gets one answer, whatever the account has, or with no account", async () => {
  const unknown = address("unknown");
  const expected = seen(await wrong(unknown), unknown);
  for (const hash of [HASH, weakHash(), NO_PASSWORD]) {
    const { email } = account(hash);
    assert.deepEqual(seen(await wrong(email), email), expected);
  }
  assert.equal((expected as { state: { error: string } }).state.error, "That email and password do not match.");
});

test("sign-in: no kind of account answers faster or slower than an unknown address", async () => {
  const emails = { current: account().email, "older hash": account(weakHash()).email, "no password": account(NO_PASSWORD).email, unknown: address("unknown") };
  await assertAlike(Object.fromEntries(Object.entries(emails).map(([k, email]) => [k, () => wrong(email)])), 5);
});

test("sign-in: an account with an older hash still signs in and is moved to the current cost", async () => {
  const user = account(weakHash());
  const a = await submit(signIn, { email: user.email, password: PASSWORD, next: "" });
  assert.equal(a.redirect, "/home");
  assert.equal(a.signedIn, true);
  assert.match(one<{ password_hash: string }>("SELECT password_hash FROM users WHERE id = ?", user.id)!.password_hash, /^scrypt\$131072\$/);
});

test("sign-in: the ninth try at one address is turned away, with or without an account", async () => {
  for (const email of [account().email, address("unknown")]) {
    const ip = freshIp();
    for (let i = 0; i < 8; i++) assert.equal(error(await wrong(email, ip)), "That email and password do not match.");
    assert.equal(error(await wrong(email, ip)), TOO_MANY);
  }
});

// Password reset

const forgot = (email: string, ip?: string) => submit(requestPasswordReset, { email }, { ip });

test("password reset: one answer, and only the registered inbox gets an email, after the answer", async () => {
  const { email, id } = account();
  const unknown = address("unknown");
  const a = await forgot(email);
  assert.equal(one("SELECT 1 FROM password_resets WHERE user_id = ?", id), undefined);
  assert.deepEqual(emailsTo(email), []);
  await a.later();
  assert.deepEqual(emailsTo(email), ["password-reset"]);
  const b = await forgot(unknown);
  await b.later();
  assert.deepEqual(emailsTo(unknown), []);
  assert.deepEqual(seen(a, email), seen(b, unknown));
  // Asked again inside a minute there is no second email, and the answer does not say so.
  const again = await forgot(email);
  await again.later();
  assert.deepEqual(emailsTo(email), ["password-reset"]);
  assert.deepEqual(seen(again, email), seen(b, unknown));
});

test("password reset: no difference in time", async () => {
  await assertAlike({ registered: () => forgot(account(NO_PASSWORD).email), unknown: () => forgot(address("unknown")) }, 9);
});

test("password reset: the fourth request for one inbox is turned away, with or without an account", async () => {
  for (const email of [account().email, address("unknown")]) {
    for (let i = 0; i < 3; i++) assert.equal((await forgot(email)).status, 200);
    assert.equal(error(await forgot(email)), TOO_MANY);
  }
});

test("password reset: an address asking about many emails is turned away on the eleventh", async () => {
  const ip = freshIp();
  for (let i = 0; i < 10; i++) assert.notEqual(error(await forgot(i % 2 ? account(NO_PASSWORD).email : address("unknown"), ip)), TOO_MANY);
  assert.equal(error(await forgot(address("unknown"), ip)), TOO_MANY);
});

test("choosing a new password: a made-up link gets one answer and is limited", async () => {
  const ip = freshIp();
  const go = () => submit(resetPassword, { token: "made-up-token-made-up", password: PASSWORD }, { ip });
  for (let i = 0; i < 10; i++) assert.equal(error(await go()), "This link has expired or was already used.");
  assert.equal(error(await go()), TOO_MANY);
});

// Sign-up

const join = (email: string, ip?: string) =>
  submit(signUp, { role: "household", name: "Ada Testwood", email, phone: "07700 900000", password: PASSWORD, postcode: "B15 2TT" }, { ip });

/**
 * KNOWN GAP, reported in the record and not fixed: sign-up signs a new account in at once, so it cannot also answer an
 * address that already has one in the same way. Closing it means an account is only usable after its emailed link is
 * opened, which is the owner's decision and needs a working email provider. This test holds the answers as they are;
 * when sign-up is made neutral it fails, and should become a comparison like the ones above.
 */
test("sign-up, KNOWN GAP (reported, not fixed): an address with an account is told so on the page", async () => {
  const { email, id } = account();
  const before = one("SELECT * FROM users WHERE id = ?", id);
  const taken = await join(email);
  assert.deepEqual((taken.state as { fieldErrors: unknown }).fieldErrors, { email: "There is already an account with this email. Sign in instead." });
  assert.equal(taken.signedIn, false);
  const fresh = await join(address("unknown"));
  assert.equal(fresh.redirect, "/find?welcome=1");
  assert.equal(fresh.signedIn, true);
  // The account itself is untouched by someone else's try, and nothing goes out in its name.
  assert.deepEqual(one("SELECT * FROM users WHERE id = ?", id), before);
  assert.deepEqual(emailsTo(email), []);
});

test("sign-up: the sixth try from one address is turned away the same, with or without an account", async () => {
  const ip = freshIp();
  for (let i = 0; i < 5; i++) assert.notEqual(error(await join(account(NO_PASSWORD).email, ip)), TOO_MANY);
  const registered = account().email;
  const unknown = address("unknown");
  const a = await join(registered, ip);
  const b = await join(unknown, ip);
  assert.equal(error(a), TOO_MANY);
  assert.deepEqual(seen(a, registered), seen(b, unknown));
  assert.deepEqual(emailsTo(unknown), []);
});

test("sign-up: the fourth try at one inbox in a day is turned away, plus-tags included, from anywhere", async () => {
  const { email } = account();
  for (const tag of ["", "+a", "+b"]) await join(email.replace("@", `${tag}@`));
  assert.equal(error(await join(email.replace("@", "+c@"))), TOO_MANY);
});

// Confirmation link: resend and confirm

test("resend: signed in only, to the account's own address whatever the form carries, three an hour", async () => {
  await assert.rejects(submit(resendConfirmLink as never, { email: account().email }), /Signed out/);

  const other = account().email;
  const jar = new Map<string, string>();
  const { email } = account();
  await submit(signIn, { email, password: PASSWORD, next: "" }, { jar });
  const resend = () => submit(resendConfirmLink as never, { email: other }, { jar });
  assert.deepEqual((await resend()).state, { sent: true });
  assert.match(String(error(await resend())), /less than a minute ago/);
  assert.match(String(error(await resend())), /less than a minute ago/);
  assert.equal(error(await resend()), TOO_MANY);
  assert.deepEqual(emailsTo(email), ["email-verify"]);
  assert.deepEqual(emailsTo(other), []);
});

test("confirming, signed out: a real link and a made-up one go to the same sign-in page", async () => {
  const real = issueVerifyToken(account().id)!;
  const made = "m".repeat(real.length);
  assert.deepEqual(seen(await submit(confirmEmail, { token: real }), real), seen(await submit(confirmEmail, { token: made }), made));
});

// Waiting list: not an account form, but it takes an email

test("waiting list: one answer, in the same time, and the sixth from one address is turned away", async () => {
  const go = (email: string, ip?: string) => submit(joinWaitlist, { email, postcode: "B45 9AA" }, { ip });
  const { email } = account();
  const unknown = address("unknown");
  assert.deepEqual(seen(await go(email), email), seen(await go(unknown), unknown));
  await assertAlike({ registered: () => go(email), unknown: () => go(unknown) }, 9);
  for (const who of [email, unknown]) {
    const ip = freshIp();
    for (let i = 0; i < 5; i++) assert.equal(error(await go(who, ip)), undefined);
    assert.match(String(error(await go(who, ip))), /Too many/);
  }
});

// Google and Apple. The provider's token endpoint is answered here; nothing reaches either of them.

const jwt = (claims: object) => `x.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.x`;
const exp = () => Math.floor(Date.now() / 1000) + 600;
type Try = { email: string; role?: string; ip?: string; sub?: string };
const attempt = (role: string) => JSON.stringify({ state: "s", verifier: "v", nonce: "n", role, next: "" });

const providers = {
  google: ({ email, role = "", ip, sub = email }: Try) => {
    globalThis.fetch = async () => Response.json({ id_token: jwt({ iss: "https://accounts.google.com", aud: "test-client", nonce: "n", exp: exp(), email, email_verified: true, sub, name: "Ada Testwood" }) });
    return ask(google.GET, "/api/auth/google/callback?code=c&state=s", { ip, cookie: `fixture_google=${encodeURIComponent(attempt(role))}` });
  },
  apple: ({ email, role = "", ip, sub = email }: Try) => {
    globalThis.fetch = async () => Response.json({ id_token: jwt({ iss: "https://appleid.apple.com", aud: "test-client", nonce: "n", exp: exp(), email, email_verified: true, sub }) });
    return ask(apple.POST, "/api/auth/apple/callback", { ip, cookie: `fixture_apple=${encodeURIComponent(attempt(role))}`, form: { code: "c", state: "s" } });
  },
};
/** A mailbox each provider runs itself, so the sign-in shows the person reads it. */
const runs = { google: "gmail.com", apple: "icloud.com" };

for (const name of ["google", "apple"] as const) {
  const go = providers[name];

  test(`${name} sign-in, an address ${name} does not run: one answer for a household, an admin, no password and no account`, async () => {
    const unknown = address("unknown");
    const expected = seen(await go({ email: unknown }), unknown);
    assert.match((expected as { redirect: string }).redirect, /\/sign-in\?sso=unmatched$/);
    const admin = account();
    run("UPDATE users SET role = 'admin' WHERE id = ?", admin.id);
    for (const email of [account().email, account(NO_PASSWORD).email, admin.email]) assert.deepEqual(seen(await go({ email }), email), expected);
  });

  test(`${name} sign-in, an address ${name} does not run: no difference in time`, async () => {
    const registered = account().email;
    await assertAlike({ registered: () => go({ email: registered }), unknown: () => go({ email: address("unknown") }) }, 9);
  });

  test(`${name} sign-in, a mailbox ${name} runs: only its owner gets here, and is signed in or told there is no account`, async () => {
    const mine = account(HASH, `ada.${name}@${runs[name]}`);
    markEmailVerified(mine.id);
    const known = await go({ email: mine.email });
    assert.equal(known.signedIn, true);
    const none = await go({ email: `nobody.${name}@${runs[name]}` });
    assert.equal(none.signedIn, false);
    assert.match(String(none.redirect), /\/sign-up\?sso=noaccount$/);
  });

  /** KNOWN GAP, the same one as the form: a new account is signed in at once. See the record. */
  test(`${name} sign-up, KNOWN GAP (reported, not fixed): an address ${name} does not run is signed in when new, refused when taken`, async () => {
    const taken = await go({ email: account().email, role: "household" });
    assert.match(String(taken.redirect), /\/sign-in\?sso=unmatched$/);
    assert.equal(taken.signedIn, false);
    assert.equal((await go({ email: address("unknown"), role: "household" })).signedIn, true);
  });

  test(`${name}: the twenty-first callback from one address is turned away, with or without an account`, async () => {
    for (const email of [account().email, address("unknown")]) {
      const ip = freshIp();
      for (let i = 0; i < 20; i++) assert.doesNotMatch(String((await go({ email, ip })).redirect), /sso=busy/);
      assert.match(String((await go({ email, ip })).redirect), /\/sign-in\?sso=busy$/);
    }
  });
}

test("google and apple: the twenty-first start from one address is turned away", async () => {
  for (const [handler, path, at] of [
    [googleStart.GET, "/api/auth/google/start", "accounts.google.com"],
    [appleStart.GET, "/api/auth/apple/start", "appleid.apple.com"],
  ] as const) {
    const ip = freshIp();
    for (let i = 0; i < 20; i++) assert.equal(new URL((await ask(handler, path, { ip })).redirect!).host, at);
    assert.match(String((await ask(handler, path, { ip })).redirect), /\/sign-in\?sso=busy$/);
  }
});
