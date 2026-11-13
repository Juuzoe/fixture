# Security audit: Fixture (C:\fixture)

13 November 2026. Commit `4f30cb5` on `main`. Read-only: this audit changed nothing in the folder, the dev server was not started, no seed or migration was run, and production was not contacted.

Line numbers are those of commit `4f30cb5`. The tree was clean when the audit began; by its end another process had uncommitted design changes in it (backdrops, tokens, the marketing pages, the footer, and a `BACKDROP` setting that moves the lines of `src/server/env.ts` down by two). None of those files bears on a finding.

How it was done: every server action, route handler, query module, auth module, CMS config, migration and admin page was read. Framework behaviour was checked in `node_modules/next/dist` (16.4.1) and `node_modules/payload/dist` (3.93.0), not assumed. Two things were executed: `npm audit --omit=dev`, and Node one-liners that feed redirect targets to `new URL()` to see where they resolve.

Skills: `saas-security` and `security-review` were both loaded. `saas-security`'s seven rules and its entry-point, header, upload and rate-limit checklists were applied by hand; its `check.mjs` validator was not run (it expects the kit's Better Auth, Postgres and action-wrapper layout, which this app does not have). `security-review` reviews a branch diff, and the tree is clean, so its categories and false-positive rules were used as a checklist on the whole app. It excludes denial of service and rate limiting; this audit was asked to cover both, so they are reported, at Low unless they unlock something else.

"Confirmed" below means the code path was read end to end, including the framework code it depends on. Nothing was exploited against a running app.

---

## 1. Findings, most severe first

### F1. Critical: any signed-in account can read the data of every admin page

**Where**
- `src/app/(site)/(app)/admin/layout.tsx:6-7` is the only place the admin role is checked.
- Each admin page calls only `requireUser()`, which checks that someone is signed in, not who (`src/server/auth/session.ts:72-77`): `admin/board/page.tsx:18`, `admin/clients/page.tsx:16`, `admin/clients/[id]/page.tsx:18`, `admin/dashboard/page.tsx:41`, `admin/emails/page.tsx:22`, `admin/introductions/page.tsx:18`, `admin/match/[id]/page.tsx:24`, `admin/pros/page.tsx:20`, `admin/pros/[id]/page.tsx:25`, `admin/visits/[id]/page.tsx:22`.

**Why the layout does not protect them**
- A layout receives its children as a `LayoutRouter` placeholder. The page segment is rendered separately and put in the response whatever the layout returns: `node_modules/next/dist/server/app-render/create-component-tree.js:361` builds the child, `:406` hands the layout only the placeholder.
- On a client navigation the server starts rendering at the segment the client says it lacks, so the layout is not run at all: `walk-tree-with-flight-router-state.js:65-70`. The `Next-Router-State-Tree` header that decides this is sent by the client.
- The bundled docs say it in words: a layout that hides a segment "does not stop them from running or from appearing in the RSC Payload" (`node_modules/next/dist/docs/01-app/02-guides/authentication.md:1356-1362`).

**Scenario.** Anyone makes a household or pro account (open sign-up, no email confirmation needed), opens `/admin/clients`, sees the "forbidden" screen, and reads the page source or the RSC response: every household's name, email and postcode is in the payload. `/admin/clients/<id>` adds phone, first line of address and the notes about the home (`admin/clients/[id]/page.tsx:36-56`). `/admin/pros` and `/admin/pros/<id>` give every pro's email, phone, vetting status and reason, including pending and rejected ones. `/admin/emails` gives the last 100 emails with their bodies: booking confirmations carry a household's address and a pro's phone, cover-visit emails carry a household's phone and address (reset and confirm links are not in it, `admin/emails/page.tsx:89`). `/admin/introductions`, `/admin/board`, `/admin/dashboard`, `/admin/match/<id>` and `/admin/visits/<id>` expose the rest. The household ids needed for the detail pages are in the list page. The admin *actions* are not affected: each calls `requireAuth("admin")`.

**Confidence.** Confirmed by reading the app and the Next 16.4.1 renderer, and stated by the bundled docs. Not executed, because the app could not be run. To see it in two minutes on a local copy: sign in as the seeded household, open `/admin/clients`, view source, search for another household's email.

**Smallest fix.** Check the role in each page, before any query. Add to `session.ts`:
```ts
export async function requireAdmin(next: string): Promise<SessionUser> {
  const user = await requireUser(next);
  if (user.role !== "admin") notFound();
  return user;
}
```
and replace `requireUser(` with `requireAdmin(` in the ten pages above. Keep the layout for the visible forbidden screen. Until it ships, treat the households' and pros' details as readable by any account.

---

### F2. Medium: open redirect after sign-in, by password or Google (`next` with a tab or newline)

**Where.** `src/features/auth/schema.ts:40-44` (`safeNext`). Used at `src/app/(site)/(marketing)/sign-in/page.tsx:29-31`, `src/features/auth/actions.ts:50` and `:66`, `src/app/api/auth/google/start/route.ts:12`, `src/app/api/auth/google/callback/route.ts:20` and `:59`.

**Why.** `safeNext` accepts anything starting with one `/` and holding no backslash. The URL parser removes tabs and newlines before parsing, so `/<tab>/evil.example` becomes `//evil.example`, another site. Checked in Node: `new URL("/\t/evil.example", "https://fixture.jlocate.com/api/auth/google/callback").href` is `https://evil.example/`, and `safeNext("/\t/evil.example")` returns it unchanged. Next passes a redirect target through untouched into `Location` and `x-action-redirect` (`node_modules/next/dist/server/app-render/action-handler.js:861-874`) and the client treats another origin as a full navigation.

**Scenario.** An attacker sends `https://fixture.jlocate.com/sign-in?next=/%09/evil.example` (or `/api/auth/google/start?next=/%09/evil.example`). The victim signs in on the real site and lands on the attacker's copy of the sign-in page saying the password was wrong, and types it again. A victim who is already signed in is redirected at once, with no interaction (`sign-in/page.tsx:31`).

**Confidence.** Confirmed for the Google callback (the exact constructor was run). Confirmed by reading for the password path and the already-signed-in path.

**Smallest fix.** Resolve, then compare origins:
```ts
export function safeNext(next: string | undefined, fallback = "/home"): string {
  if (!next || !next.startsWith("/") || /[\\\x00-\x1f\x7f]/.test(next)) return fallback;
  const u = new URL(next, "http://local.invalid");
  return u.origin === "http://local.invalid" ? `${u.pathname}${u.search}${u.hash}` : fallback;
}
```

---

### F3. Medium: one unauthenticated endpoint can empty the rate limiter, which lifts every limit including sign-in

**Where.** `src/server/rate-limit-core.ts:2` and `:14` (one shared map, 10,000 keys, the oldest key deleted when full); `src/app/api/events/route.ts:15-16` with `src/features/analytics/record.ts:13-18` (the bucket key is the `fixture_vid` cookie, which the client chooses).

**Scenario.** An attacker guesses eight passwords for one email (the limit, `src/features/auth/actions.ts:56`), then sends about 10,000 `POST /api/events` requests, each with `fixture_consent=yes` and a fresh `fixture_vid`. Each makes a new key; the `signin-email:` and `signin-ip:` keys become the oldest and are deleted, and the count starts again from zero. The flood requests are tiny and need no valid body. At a few hundred requests a second that is tens of thousands of guesses a day against one account instead of 768, against passwords whose only rule is eight characters (`schema.ts:19`). The same flush resets sign-up (5 an hour), forgot-password and the Google start limit.

**Confidence.** Confirmed by reading; not run.

**Smallest fix.** Key the `events` bucket on `clientKey()` (the address), not the cookie. And stop a full map from dropping live buckets: give each bucket its own map, or when full delete only entries whose window has passed.

---

### F4. Medium: an account its real owner confirms stays usable by whoever created it (pre-hijack through Google sign-in)

**Where.** `src/server/auth/users.ts:87-96` (`claimByProvider` only resets an *unconfirmed* account); `src/server/auth/verify.ts:41-52` and `src/features/auth/actions.ts:136-140` (anyone holding the link confirms the address, signed in or not); `src/app/api/auth/google/callback/route.ts:34-39`.

**Scenario.** The attacker signs up with the victim's email and a password of their own. Fixture emails the victim a confirmation link. The victim, who was about to join anyway or simply clicks, confirms. The account is now confirmed, with the attacker's password and session intact. When the victim later uses "Continue with Google", `claimByProvider` sees a confirmed account and resets nothing. The victim adds their address, phone and card; the attacker signs in with the password and reads them, and can book visits on the saved card. If the victim uses "forgot password" instead, the attacker is locked out (`reset.ts:47-51`), so only the Google path is open.

**Confidence.** Plausible. The logic is confirmed by reading; it needs the victim to confirm an email they did not ask for and then to choose Google, and Google sign-in to be switched on.

**Smallest fix.** In `confirmEmail`, accept the token only from a session of the same account (`getSession()?.id === row.user_id`), otherwise send the person to sign in. The attacker never sees the link, and the owner cannot sign in without a reset, which removes the attacker.

---

### F5. Low: open redirect after saving Your home (`next` accepts `/\host`)

**Where.** `src/app/(site)/(app)/account/page.tsx:25` and `src/features/households/actions.ts:54-55`. Both check only "starts with `/`, not `//`", without `safeNext`'s backslash rule. Browsers read `\` as `/`: `new URL("/\\evil.example", "https://fixture.jlocate.com/account").href` is `https://evil.example/` (run in Node).

**Scenario.** A signed-in household follows `https://fixture.jlocate.com/account?next=/%5Cevil.example`, sees its real Your home page, presses Save, and lands on an attacker's page asking it to enter its card again.

**Confidence.** Confirmed by reading and by the URL test.

**Smallest fix.** Use the corrected `safeNext` from F2 in both places.

---

### F6. Low: Payload's REST API accepts the session cookie with no origin check, and the cookie can be planted from a sibling site

**Where.** `src/cms/auth.ts:19-33` reads `fixture_session` straight from the headers. Payload's own CSRF check lives only in its JWT cookie reader (`node_modules/payload/dist/auth/extractJWT.js:17-36`), which this strategy does not go through. The cookie is named without the `__Host-` prefix (`src/server/auth/session.ts:11`, `:21-23`). `signIn` ignores the credentials typed when a session already exists (`src/features/auth/actions.ts:48-50`).

**Scenario.** The site is at `fixture.jlocate.com`, so every `*.jlocate.com` page is same-site and `SameSite=Lax` does not apply between them. A script injected into jlocate.com (an XSS there, or a takeover of any subdomain) can:
1. while the admin is signed in to Fixture, send `POST https://fixture.jlocate.com/api/globals/site-settings` as a plain multipart form post with the admin's cookie attached (Payload reads the document from its `_payload` field, `node_modules/payload/dist/utilities/addDataAndFileToRequest.js:31-52`, so no preflight is needed), and put a link of its choosing in the announcement bar on every public page; or create, publish and delete guides and pictures the same way;
2. set a `fixture_session` cookie for `.jlocate.com` holding the attacker's own session. A visitor who then "signs in" is left in the attacker's account, and saves their address and card into it.

Server actions are not affected: Next compares `Origin` with the host (`action-handler.js:434-446`).

**Confidence.** Plausible: confirmed by reading, but it needs a foothold on another `jlocate.com` host.

**Smallest fix.** In `fixtureSession.authenticate`, return `{ user: null }` when an `Origin` header is present and is not the site's own origin. In production name the cookie `__Host-fixture_session` (same name in `cms/auth.ts:4`). In `signIn`, when credentials arrive while a session exists, verify them and replace the session.

---

### F7. Low: Google sign-in joins an existing account on the email claim alone

**Where.** `src/app/api/auth/google/callback/route.ts:34-39`, `src/server/auth/google-claims.ts:14-19`. The account is found by `email`; Google's stable `sub` is not stored, and `hd` is not looked at.

**Scenario.** A Google account can be made on any address its creator controlled at the time, and Google goes on reporting `email_verified: true` for it. Someone who once held `name@formeremployer.co.uk`, or who re-registers a lapsed domain, signs in with Google and is put straight into the Fixture account of the address's current owner, who is not told.

**Confidence.** Plausible; narrow precondition. Google's own guidance treats the email as authoritative only for `@gmail.com` or when `hd` is set.

**Smallest fix.** Store `google_sub` the first time and match on it afterwards. For a first Google sign-in to an existing account whose address is not `@gmail.com` and carries no `hd`, send an emailed link to finish instead of signing in.

---

### F8. Low: no Content-Security-Policy and no HSTS, in the app or in the server kit's site block

**Where.** `next.config.ts:19-33` sets `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy` and a `Permissions-Policy`, and nothing else. `deploy/README.md` names no headers added by Caddy, and the kit's site block is a bare `reverse_proxy` (`C:\server-kit\bin\new-app:158-159`).

**Scenario.** With no CSP, the first script-injection bug anywhere (the app's own code, Payload's admin, a dependency) runs with nothing to contain it: it can load script from anywhere and send data anywhere. With no HSTS, someone on a shared network who intercepts a visitor's first plain-http request to the domain can keep them on a fake http copy; the session cookie is `Secure` and is not exposed, but a typed password would be.

**Confidence.** Confirmed for the app and the kit template. The live site block was not read (section 3).

**Smallest fix.** Add to the header rule in `next.config.ts`:
- `Strict-Transport-Security: max-age=31536000` (without `includeSubDomains`: jlocate.com hosts another product, so that is the owner's call);
- a static policy, tried first as `Content-Security-Policy-Report-Only`: `default-src 'self'; script-src 'self' 'unsafe-inline' https://js.stripe.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self' https://api.stripe.com; frame-src https://js.stripe.com https://hooks.stripe.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self' https://connect.stripe.com; object-src 'none'`. Payload's admin needs the inline allowances; check its screens before enforcing.

---

### F9. Low: rate-limit gaps

**Where and what**
1. `src/features/auth/actions.ts:56`: the per-email sign-in limit counts every attempt before the password is checked. Eight wrong guesses every 15 minutes keep a known address, the admin's included, from signing in with the right password. One address can hold two accounts locked within its own 20-per-15-minutes allowance.
2. `src/features/auth/actions.ts:167`: `resetPassword` runs scrypt on the submitted password before it looks at the token, with no limit. Anyone can post junk tokens and keep the four hashing threads busy, which slows every real sign-in.
3. `src/app/api/events/route.ts:16`: 600 rows an hour per cookie value, and the cookie is free to change, so the `events` table grows without bound on a disk shared with the other products. The admin's front page and the Audience view load every row of the period into memory (`src/features/analytics/reports.ts:45`, called at `src/cms/views/dashboard.tsx:29`).
4. `next.config.ts:42`: the 11 MB body limit meant for photos applies to every server action, the signed-out ones included.
5. Nothing limits asks (`src/features/introductions/actions.ts:61`), though the one-open-request index caps the emails a household can cause.

**Confidence.** Confirmed by reading.

**Smallest fix.** (1) Keep the per-address limit hard, and make the per-email one a growing delay instead of a refusal. (2) Check the token first (`isResetTokenValid`), hash only if it is live, and add `allow("reset-submit", ip, 10, hour)`. (3) Key events on the address (F3) and cap rows per day. (4) Leave the limit at its default and raise it only where the photo is posted, or accept it.

---

### F10. Low: account enumeration through sign-up's message and through response time

**Where**
- `src/features/auth/actions.ts:79-81`: sign-up answers "There is already an account with this email".
- `src/features/auth/actions.ts:60-61`: sign-in runs scrypt only when the address exists, so a known address answers some tens of milliseconds slower.
- `src/features/auth/actions.ts:153-160`: forgot-password gives the same words either way (`:161`), but waits for the email provider only when the address exists.

**Scenario.** Someone with a list of local email addresses learns which belong to Fixture households or pros, at 5 (sign-up), 80 (sign-in) or 10 (forgot) probes an hour per address, or without limit after F3.

**Confidence.** Confirmed by reading; the timing gap was not measured.

**Smallest fix.** Sign-in: when no user is found, verify against a fixed dummy hash. Forgot: do not await the send; the outbox retry delivers it. Sign-up: accept it as a product choice, or answer "check your inbox" for both cases.

---

### F11. Low: reset and confirmation links are kept in clear in `email_outbox`

**Where.** `src/server/mail/send.ts:19-28` stores the whole email body, link included. The tokens are hashed in their own tables (`src/server/auth/reset.ts:23-28`, `verify.ts:23-29`), but the row with the clear link is never emptied or deleted.

**Scenario.** Anyone who can read `app.db` within the hour, or a nightly backup taken while a link is live (backups run at 03:30 and can be copied off the server), can open a reset link and take the account. The admin page hides these bodies (`admin/emails/page.tsx:89`); the file does not.

**Confidence.** Confirmed by reading.

**Smallest fix.** For the kinds in `SECRET_KINDS` (`src/server/mail/policy.ts:32`), blank `body` once the send succeeds, and blank unsent ones when they pass their retry age.

---

### F12. Low: notes and names carry line breaks into Fixture's own emails

**Where.** `src/server/mail/notices.ts:48` and `:63` put the household's or pro's note into the email as written; the note is trimmed only at its ends (`src/features/introductions/actions.ts:58`, `:125`). Names allow any characters (`src/features/auth/schema.ts:12`).

**Scenario.** A household (a free account) asks a pro with a note that ends its quote, leaves two blank lines, and continues "Fixture: your payouts are paused. Confirm your bank details at https://evil.example". The pro receives it inside an email from Fixture's own, DKIM-signed, address, where it reads as Fixture's paragraph. A pro can do the same to a household in a decline note.

**Confidence.** Confirmed by reading. It is content injection into a plain-text body, not header injection: mail goes to Resend as JSON (`src/server/mail/send.ts:45-48`).

**Smallest fix.** In `notices.ts`, collapse whitespace in notes to single spaces before quoting them. Restrict names to letters, spaces, apostrophes, hyphens and dots.

---

### F13. Low: photo upload trusts the type the browser states; sharp decodes much more than the three allowed

**Where.** `src/features/cleaners/actions.ts:125` checks `file.type`, which the sender sets. `src/server/photos.ts:27` hands the bytes to sharp, which also reads SVG (through librsvg), GIF, TIFF, AVIF and others. The pixel limit is 50 million.

**Scenario.** A pro account (free to make, no vetting needed) posts an SVG labelled `image/png`. The server parses attacker-written XML and CSS in a native library that was never meant to be reachable, and filter-heavy SVGs or 50-megapixel images, twenty an hour per account, tie up CPU and memory under the app's cap. External references in the SVG are not followed (no base path), and the stored file is always a re-encoded 640-pixel WebP, so this is exposure and load, not file disclosure.

**Confidence.** Confirmed by reading that the type is not checked from the bytes; libvips behaviour on hostile input was not tested.

**Smallest fix.** Before processing: `const { format } = await sharp(bytes).metadata(); if (!["jpeg","png","webp"].includes(format ?? "")) throw …`. Lower `limitInputPixels` to about 25 million (a 24 MP phone photo).

---

### F14. Low: a Stripe event that fails once is never handled again

**Where.** `src/features/visits/engine.ts:327` records the event id as seen before doing the work. If the work throws, the route answers 500 so Stripe retries (`src/app/api/stripe/webhook/route.ts:21-23`), and the retry is answered "duplicate".

**Scenario.** A `setup_intent.succeeded` for a household that closed the tab arrives while Stripe's API is briefly unreachable: `completeSetup` throws, the retry is dropped, the card is never saved and the visits stay unconfirmed. An `account.updated` that fails inside `retryForPro` leaves that pro's waiting visits unheld until the next round.

**Confidence.** Confirmed by reading.

**Smallest fix.** Record the event after the handler succeeds, or delete its row in the `catch` before rethrowing.

---

### F15. Low: payments fall back to the test double in production when the Stripe key is missing

**Where.** `src/server/payments.ts:19-27`, `src/server/env.ts:23`, `src/features/payments/service.ts:46-52`.

**Scenario.** On the live server, if `STRIPE_SECRET_KEY` is absent (never set, a typo in its name, a lost env file), the app starts without complaint on the stand-in. Households "pay" by picking a test card, visits show Confirmed and later Paid, pros turn up, and no money exists. Any pro can switch their own payouts on from `/account/payouts/test-onboarding`. The form says it is test mode, but nothing stops the bookings.

**Confidence.** Confirmed by reading. Which mode the live server runs in was not checked.

**Smallest fix.** In `env.ts`, refuse to start in production unless `STRIPE_SECRET_KEY` is set or a deliberate `PAYMENTS=test-double` is.

---

### F16. Low: privacy promises the code does not keep

**Where**
- `src/features/analytics/record.ts:63` (`pruneEvents`) is never called, so analytics rows are not deleted at 13 months as the privacy page says (`src/app/(site)/(marketing)/privacy/page.tsx:50`).
- Nothing deletes waitlist rows at 12 months (`privacy/page.tsx:45`).
- `email_outbox` keeps every email body, with addresses and phone numbers, for ever.
- The address given for data requests is `hello@fixture.example` (`src/lib/brand.ts:7`, used at `privacy/page.tsx:148` and in every email), which cannot receive mail.
- There is no deletion or export in the app; both depend on that address.
- A booking confirmation, with the household's address and the pro's phone, is sent to an address nobody has confirmed (`src/features/introductions/emails.ts:50-70`).

**Scenario.** A person asking for their data or its deletion gets a bounce. Data kept past its stated period is in scope of any later breach, F1 included.

**Confidence.** Confirmed by reading.

**Smallest fix.** Call `pruneEvents` from the ten-minute job (`src/server/jobs.ts`), add the same for the waitlist and for old outbox bodies, and take the support address from a setting on the server.

---

### F17. Info: two endpoints return internal error text

`src/app/api/health/route.ts:11` returns the database error message, which can hold the database path, to anyone. `src/app/api/stripe/webhook/route.ts:16` returns the signature library's message, including "STRIPE_WEBHOOK_SECRET is not set". Return a fixed text and log the detail.

---

## 2. Checked and found sound

| Area | What makes it sound |
|---|---|
| Every server action checks the caller first | `requireAuth(role)` at `introductions/actions.ts:62,122,143,155,181`; `visits/actions.ts:28,39,49,61,68`; `payments/actions.ts:14,23,32,38,46`; `cleaners/actions.ts:34,101,122,140,148,161`; `households/actions.ts:31,61`; `admin/email-actions.ts:9`; `auth/actions.ts:129`. The signed-out ones (sign-in, sign-up, forgot, reset, confirm, sign-out, waitlist) are meant to be. |
| A household cannot act on another's introduction | `introductions/actions.ts:147` (withdraw), `:159-160` (end); the profile used when asking is the caller's own (`:77`). |
| A pro can answer only their own request | `introductions/actions.ts:127`. |
| Visits: cancel, confirm hold, client secret | `visits/actions.ts:14-18` (side of the visit), `:41`, `:51`. |
| Introduction page | `introductions/[id]/page.tsx:26-27` (party or admin, else 404). |
| Phone and address before acceptance | Postcode, address and home notes only when accepted (`introductions/[id]/page.tsx:87-88`, `:102`); phone only when accepted (`:110-114`); the new-request email carries first name, district and note only (`server/mail/notices.ts:39-54`). (F1 bypasses this through the admin pages.) |
| Signed-out visitor sees first name and initial only | `find/page.tsx:191`, `pros/[id]/page.tsx:63`, `lib/names.ts:2-6`; the cards are server components, so the full name is not sent. Unapproved pros are 404 (`cleaners/queries.ts:74-77`). |
| Photos route | `api/photos/[id]/route.ts:12-17`: unapproved pro's photo only to its owner or the admin. Path cannot be traversed: `server/photos.ts:16`. Always re-encoded to WebP with metadata dropped: `server/photos.ts:27-31`. Served as `image/webp` with `nosniff`. |
| Payload admin and REST for non-admins | Only an unexpired session of an `admin` user authenticates: `server/auth/session-token.ts:8-17`, `cms/auth.ts:23-24`. Local login, first-register, forgot and reset are refused: `cms/collections/admins.ts:13` with `payload/dist/auth/operations/registerFirstUser.js:9-11`. Admins cannot be created or changed through the API: `admins.ts:14-19`. Anonymous reads are limited to published guides (`posts.ts:44`), pictures and the announcement. GraphQL is off: `payload.config.ts:54`. The custom Audience view checks the user itself: `cms/views/audience.tsx:84`. |
| Sign-up cannot make an admin | `auth/schema.ts:11`, `server/auth/users.ts:31-34`; `ADMIN_EMAILS` is read nowhere. |
| Session token and cookie | 32 random bytes, SHA-256 at rest, `httpOnly`, `sameSite=lax`, `secure` in production: `server/auth/session.ts:17-31`. A new token at every sign-in, so nothing presented beforehand is adopted. Expiry enforced: `:54-57`. Sign-out deletes the row: `:33-38`. |
| Sign-out is a POST | The `/sign-out` page only shows a button bound to the action: `sign-out/page.tsx:28`, `auth/actions.ts:172-176`. |
| What server actions rely on | POST only, `Origin` compared with `X-Forwarded-Host`/`Host`: `next/dist/server/app-render/action-handler.js:434-446`; docs `01-app/02-guides/data-security.md:546-550`. No `allowedOrigins` widening in `next.config.ts`. |
| Passwords | scrypt N=16384, r=8, p=1, 16-byte salt, constant-time compare: `server/auth/password.ts:7-28`. |
| Reset and confirm tokens | 32 random bytes, hashed in their tables, 60 minutes and 24 hours, single use inside a transaction, one a minute per account: `server/auth/reset.ts:19-29,40-53`, `verify.ts:19-29,41-51`. A reset ends every session: `reset.ts:51`. The confirm page needs a button press, so mail scanners do not spend the link: `verify-email/page.tsx:47`. Links are built from the configured address, not the Host header: `lib/brand.ts:5`. |
| Google flow mechanics | State, nonce and PKCE S256: `server/auth/google.ts:23-32,40-43`. State compared, cookie cleared after one use: `callback/route.ts:21,29`. Fixed redirect URI: `google.ts:18`. Issuer, audience, nonce, expiry and `email_verified` checked: `google-claims.ts:14-17`. The ID token comes straight from Google's token endpoint over TLS, which OpenID Connect accepts in place of a signature check. Admins are refused: `callback/route.ts:37`. An unconfirmed account loses its password and sessions when claimed: `users.ts:89-93`. |
| `next` on sign-up | Restricted to `/find` and `/pros/` prefixes, which cannot leave the host: `auth/schema.ts:50-54`, `sign-up/page.tsx:36`. |
| Client address for limits | The last `X-Forwarded-For` entry: `server/rate-limit.ts:9-13`. Caddy, with no trusted proxies configured (its default, and the kit's template), replaces what the visitor sent, and the app listens on 127.0.0.1 only (`package.json:8`), so it cannot be forged from outside. If Cloudflare or an IPv6 record is ever added, the key needs revisiting. |
| SQL | Every value is bound. The only interpolations are constants and a whitelisted sort: `cleaners/queries.ts:163-164` with `admin/pros/page.tsx:25-26`. |
| XSS | One `dangerouslySetInnerHTML`, on constants, with `<` escaped: `lib/json-ld.tsx:3`. Guides render to React elements; links limited to site paths, https and mailto: `features/blog/markdown-parse.ts:62-66`. |
| Stripe webhook | Raw body verified against each secret before anything is read, refused when none is set: `api/stripe/webhook/route.ts:9-17`, `server/payments.ts:44-56`. Each event id once: `visits/queries.ts:226-229`. Holds are re-read from Stripe, not taken from the event: `engine.ts:333-338`. |
| Amounts | Never from the client. Rate from the pro's profile, fee computed and locked server-side: `introductions/actions.ts:32-41,86,102-112`. Rates bounded: `cleaners/schema.ts:13`. Holds and captures use the stored figures with idempotency keys: `engine.ts:135-144,158,193`. |
| Saved card belongs to the caller | `payments/stripe-gateway.ts:55-56`. |
| Connect return and refresh | Need a pro's session and read the status from Stripe, trusting nothing in the URL: `api/stripe/connect/return/route.ts:7-10`, `refresh/route.ts:7-9`. |
| Test double with Stripe set | The stand-in page is 404 and its action refuses: `account/payouts/test-onboarding/page.tsx:19`, `payments/actions.ts:47-49`. |
| `/states` | 404 in production: `app/(site)/states/page.tsx:20`. |
| Secrets | `.env*` ignored except the example (`.gitignore`); no key in the tree or in the names of files ever added; the only passwords are the seeded demo accounts (`scripts/seed.ts:23-24`, `src/lib/demo.ts:6`), shown only when `DATABASE_TEMPLATE` is set (`components/test-notice.tsx:11`). Env parsed once with named failures: `server/env.ts:8-35`. |
| Logging | Ids and error objects only; email text printed only outside production: `server/mail/send.ts:35`. Error pages show a digest, not the server's message: `components/load-error.tsx:17`. |
| Analytics | Recorded only after a yes: `analytics/record.ts:13-18`. No address, no user-agent, district not postcode: `:26-44`. The admin's own browsing is left out: `api/events/route.ts:28`. |
| Search engines | `X-Robots-Tag: noindex` on everything (`next.config.ts:25`), `robots.ts` disallows all, `/find` and `/pros/[id]` carry their own noindex. |
| Other headers | `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` for camera, microphone and location, no `X-Powered-By`: `next.config.ts:6,26-29`. |

### Dependencies (`npm audit --omit=dev`: 16 reported, none applies to a running production server)

| Package | Reported | Does it apply |
|---|---|---|
| dompurify 3.4.15, through monaco-editor | Critical, several XSS bypasses | No. Monaco is Payload's code editor, loaded only for `code` and `json` fields; no collection here has one, and only the signed-in admin's own input could reach it. Fixed by `npm audit fix`. |
| happy-dom 20.14.6, through @lexical/headless | High, code execution and SSRF on untrusted HTML | No. It is imported only by `@lexical/headless/dom`; Payload imports the root entry, and the app converts only the admin's own rich text to and from Markdown. |
| esbuild, through drizzle-kit | Moderate, dev-server request forgery | No. Build-time tooling for Payload's migrations; no esbuild dev server runs. |
| deepmerge, through payload | Low, prototype poisoning of returned objects | No practical path: the merged input is Payload's own config. |

No advisory of their own was reported for next 16.4.1, payload 3.93.0, stripe 23.0.1 or sharp 0.35.5 (the Payload packages are listed only because they depend on deepmerge).

---

## 3. Not checked, and why

- **Nothing was run.** The task barred starting the app, so every finding rests on reading. F1 and F3 in particular should be reproduced on a local copy before and after the fix.
- **The live server.** No ssh and no request to `fixture.jlocate.com`. Not seen: the real `/etc/caddy/sites/fixture.caddy` (headers, HSTS, logging; it was edited by hand for the sslip.io redirect), `/etc/fixture.env` (whether Stripe keys are set and in which mode, whether Google sign-in is on, whether `NEXT_PUBLIC_APP_URL` is set), file permissions under `/var/lib/fixture`, and whether Caddy keeps any access log (the kit's template writes none, so a scrape through F1 may have left no trace). One request settles the headers: `curl -sI https://fixture.jlocate.com/`.
- **Whether the production database was ever seeded.** If it was, `admin@fixture.local` exists there with a password that is in the repository. On the server: `SELECT email, role FROM users WHERE email LIKE '%@fixture.local'`.
- **Third-party consoles.** Stripe (webhook endpoints, subscribed events, Connect settings), Google Cloud (authorised redirect URIs, consent screen), Resend (SPF, DKIM, DMARC).
- **The Vercel demo's settings.** By design its seeded admin password is known to anyone who can read the repository.
- **Payload's internals** beyond the paths cited: upload type detection, file serving under `/api/media/file`, its server functions. Only admins can write there.
- **sharp and libvips on hostile files.** The limits were read, not tested.
- **Git history for secrets.** Only the names of files ever added and patterns in the current tree were checked (46 commits); no history scanner was run.
- **`saas-security`'s validator** (`check.mjs`) and the `security-review` sub-task procedure were not run, for the reasons at the top.
