# Security audit: Fixture, 15 November 2026

Commit 14f220d on handbook-seo-copy-ux, read with the security-audit skill in its quick profile. The full run (prompts, ledger, findings.json, NEEDS-VALIDATION.md) is outside the repository on the machine that ran it, at ~/security-audit-skill/fixture/run-1.

## Run

- **Profile:** quick (one hunter wave, one final coverage critic, one independent verifier per candidate). This is a partial pass, not complete coverage.
- **Scope:** the whole repository at commit 14f220d (branch handbook-seo-copy-ux). Out of the repository: the Caddy site file, the production env file, the server kit, DNS.
- **Budget:** 22 agent invocations; 21 spent (4 reconnaissance, 6 hunters, 1 final critic, 10 verifiers).
- **Execution:** source only. The audit host (Windows 11 Home) has no OS-enforced sandbox, so no agent ran target code. For the same reason no record could reach `confirmed`: every surviving lead is `needs_validation` with the missing local result named.
- **Prior runs:** none.
- **Run status: incomplete.** The skill's `validate-findings.cjs` and `validate-coverage-ledger.cjs` refuse to run on this host ("OS no-follow and nonblocking input protection is unavailable"). `findings.json` was checked by hand against `report-schema.json`; the ledger was not machine-validated.
- **Deferred coverage (6 units):** CSRF on the site's own server actions and GET handlers; the vetting lifecycle when a pro edits their documents; a per-household budget on introduction emails; admin list pages' guards and parameters; background jobs, outbox, retention and migrations; owner and state checks in secondary actions (reviews, waitlist, photo removal, breaks). The first three were raised by hunters, the last three by the final critic.

## Posture

The core controls held under six independent reviews: every server action checks role and owner; sessions are hashed, rotated and revoked; Stripe webhooks are signed, deduplicated and re-read from Stripe; prices are locked server-side; uploads are sniffed, bounded and re-encoded; Payload has one credential path. The leads cluster in three places: identity edges (provider sign-in, redirects, the attempt cookie), data keyed by email rather than account (export), and anonymous work with no ceiling (bodies, analytics, email).

## Confirmed findings

None. See the run notes: no sandboxed execution was possible.

## Needs validation (10, no severity)

| Lead | Trace starts at | Blocker beyond no sandbox |
| --- | --- | --- |
| Export gives email-keyed outbox and waitlist rows to an unverified account | src/features/auth/actions.ts:109 | Support address configuration in production |
| A paused or rejected pro can still accept a waiting request | src/features/introductions/actions.ts:122 | Owner policy on waiting requests |
| Provider sign-in joins a passwordless account on an unvouched address; links survive reset | src/app/api/auth/google/callback/route.ts:20 | Provider sign-in enabled; provider behaviour |
| safeNext returns '//host' for dot-segment input (open redirect) | src/app/(site)/(marketing)/sign-in/page.tsx:29 | none |
| Attempt cookies lack __Host- (login CSRF from a sibling host) | src/app/api/auth/google/callback/route.ts:13 | Sibling hosts, HSTS on the parent domain |
| Names and the address line add their own lines to plain-text emails | src/app/api/auth/apple/callback/route.ts:29 | Apple sign-in enabled |
| A cancelled cover visit is offered for cover; one slot charged twice | src/features/visits/actions.ts:39 | none |
| Anonymous handlers buffer whole request bodies | src/app/api/events/route.ts:14 | Caddy body limit; memory cap |
| Analytics rows kept 13 months and read whole by the admin dashboard | src/app/api/events/route.ts:16 | Measured stall; memory cap |
| Email budgets per account let throwaway accounts flood one inbox | src/features/auth/actions.ts:80 | Resend plan and key |

Details, plans and owner checks: NEEDS-VALIDATION.md. Machine records: findings.json.

## Hardening notes (not findings)

Validate the announcement link; reject backslashes in blog links; reject cross-site requests to Payload's API even without an Origin; base OAuth callback redirects on the configured URL; email the account when a provider identity is linked; fail closed when NEXT_PUBLIC_APP_URL is unset in production; ignore *.p8 and *.key; use npm ci on the Vercel demo; key IPv6 limits on /64; keep per-account sign-in counts in the database; re-read Stripe account status on account.updated; mark an introduction ended before cancelling its visits; deduplicate the waitlist; rotate the visitor cookie on sign-up; the Vercel demo's public admin password; confirm Caddy replaces client X-Forwarded-* headers and passes the security headers through.

## Coverage

18 units: 4 covered, 8 candidate (all decided needs_validation), 6 deferred. The final critic proposed three missing units, recorded as deferred under the quick profile.

## After the audit (outside its evidence)

The owner asked for the leads to be fixed at once. Every lead above was fixed in the repository on the same branch, and ten hardening notes with it (announcement link, blog links, Payload's cross-site check, NEXT_PUBLIC_APP_URL failing closed, *.p8 and *.key ignored, npm ci on the demo, Google's hd matched to the address's domain, the provider sign-in replacing any session, a password length cap, cover refused once an arrangement ends). The rest of the hardening list is still open.

Regression tests in the project's own suites: unit tests for the redirect, email flattening, inbox keys, provider names, Google's hd check and the capped body reader; end-to-end tests for the redirect, the 413 on an oversized webhook body, the unverified export, and the support address at sign-up. The redirect and email tests were run against the pre-fix code first and failed there. The paused-pro, provider-join, attempt-cookie, analytics and double-cover fixes have no regression test yet.

## The ten leads and where each was fixed

### Provider sign-in attempt cookies lack the __Host- prefix, so a host that can write a cookie for the site can sign a visitor into the attacker's account

readAttempt (src/server/auth/provider-sign-in.ts:13-20) applies no integrity check, and the attempt cookies are set without the __Host- prefix (src/app/api/auth/google/start/route.ts:18-24, src/app/api/auth/apple/start/route.ts:19-25).

Fixed in: src/server/auth/google.ts, apple.ts and both start and callback routes: __Host-fixture_google and __Host-fixture_apple with Path=/ in production.

### Provider sign-in joins an existing passwordless account on an address the provider does not vouch for, and neither a claim nor a password reset unlinks it

finishProviderSignIn uses ownsAddress to protect only accounts that have a password (src/server/auth/provider-sign-in.ts:36); unvouched new accounts are marked confirmed (:59); recovery (users.ts:87-96, reset.ts:40-54) revokes sessions but not user_identities.

Fixed in: src/server/auth/provider-sign-in.ts: an existing account is joined only when the provider vouches for the mailbox; an unvouched new account is left unconfirmed. users.ts claimByProvider and reset.ts redeemResetToken delete user_identities. google-claims.ts: hd must match the address domain.

### safeNext returns a scheme-relative '//host' for dot-segment input, so /sign-in and /sign-up redirect signed-in visitors off-site

safeNext (src/features/auth/schema.ts:51-61) validates the resolved origin but returns the normalised pathname without rejecting a leading '//'.

Fixed in: src/features/auth/schema.ts: safeNext refuses a resolved path starting with //. Tests in schema.test.ts and tests/e2e/security.spec.ts.

### Email limits are per account, so cheap unverified accounts multiply the confirmation and deletion emails sent through Fixture's provider to one inbox

Outbound email bounds are keyed on the account or the exact address string, account creation is cheap, and nothing bounds email per normalised mailbox or in total.

Fixed in: src/lib/inbox.ts (inboxKey); src/features/auth/actions.ts: sign-up and confirmation links limited per inbox, the support address refused; src/features/account/actions.ts: deletion requests per inbox, a daily ceiling, the copy only to a confirmed address.

### Anonymous, self-consented analytics rows are kept for 13 months, and every load of the admin dashboard or Audience view reads the whole reporting window into memory, synchronously, in the one shared process

Event volume and cardinality are bounded only per client address, and reports materialise the whole window in memory without caps or SQL-side aggregation.

Fixed in: src/features/analytics/reports.ts: pages added up in SQL, 12 rows back; migration 0014 indexes events(at); src/app/api/events/route.ts: 50,000 page views a day at most.

### Account export gives email-keyed outbox and waitlist rows to an unverified account that merely claimed the address

exportAccount (src/features/account/export.ts:82,84) binds the email_outbox and waitlist sections to the account's email string, not to the user id or verified ownership, and the export route (src/app/api/account/export/route.ts:7-10) does not require emailVerified.

Fixed in: src/features/account/export.ts: outbox and waitlist only for a confirmed address, outbox only since the account was made. Test in tests/e2e/security.spec.ts.

### A pro the admin paused or rejected can still accept a waiting request, which reveals the household's address, notes and phone and starts held visits

The approved-only vetting rule is enforced when a request is created but not when the pro accepts it (src/features/introductions/actions.ts:121-130), and decideCleaner leaves open requests in place.

Fixed in: src/features/introductions/actions.ts: accepting requires an approved pro; declining still works.

### A cover visit cancelled by its own pro is offered for cover next to the visit it covered, so one slot can be covered, held and charged twice

Coverability is decided per visit row (cancelled_by = 'pro' and no live direct cover), not per original slot; a cancelled cover is not excluded from cover and nothing enforces one live visit per slot.

Fixed in: src/features/visits/engine.ts, queries.ts, describe.ts: no cover for a cover visit, none after an arrangement ends, none when the slot already has a live visit.

### Names from Apple sign-in and the household address line can add their own lines to plain-text Fixture emails sent to other users

Plain-text email builders in src/server/mail/notices.ts and templates.ts interpolate account-typed fields (names, address line) without the line normalisation applied to notes, and provider sign-in (apple-claims.ts appleGivenName, google-claims.ts, provider-sign-in.ts) stores names without the sign-up character rule.

Fixed in: src/server/mail/templates.ts compose(): every line and the subject flattened; notices.ts uses it; src/lib/names.ts personName() holds provider names to the sign-up rule. Test in notices.test.ts.

### Anonymous route handlers buffer the whole request body before any size check

Unauthenticated route handlers call req.text()/json()/formData() on an uncapped stream; the events bound (route.ts:18) is checked after the read; serverActions.bodySizeLimit covers actions only.

Fixed in: src/server/body.ts: readTextCapped and refuseLargeBody, used by the events, Stripe webhook and Apple callback routes and by the Payload API route. Tests in body.test.ts and tests/e2e/security.spec.ts.

## Run 2: the six deferred units (15 November 2026)

Commit d60358f, quick profile, scoped to the six units above that run 1 deferred; the full run is at ~/security-audit-skill/fixture/run-2. Six hunters, one final critic and four verifiers (11 agents), source only, run incomplete for the same reason as run 1 (the validators refuse to run here; findings.json and the ledger were checked by hand). No reconnaissance agent ran: run 1's map was refreshed against the diff.

Covered with nothing found: CSRF on the site's own actions and GET handlers (Next 16.4.1 refuses a cross-site action on Origin, the session cookie is `__Host-` and explicitly SameSite=Lax, and no page changes state on load); the admin pages (each calls requireAdmin first, sort and dir are allowlisted, everything else is bound); the secondary actions (reviews, waiting list, photo removal, breaks and household saves bind to the signed-in user). Four leads, all needs_validation, no severity:

### An approved pro can change or clear the documents they were vetted on and stay approved, listed and bookable

saveCleaner wrote the DBS and insurance status and dates for a pro in any status and sent only a rejected pro back to the queue; the dates took any text and were the only input to the admin's "Documents to renew".

Fixed in: src/features/cleaners/actions.ts (any change to either document after a decision sends the pro back to pending, off the list; regulars carry on), schema.ts (real dates only; documentsChanged), home page notice. Tests in src/features/cleaners/schema.test.ts and tests/e2e/security.spec.ts.

### Rejecting an approved pro leaves their accepted arrangements running

decideCleaner changed only the profile row; the payment round kept planning, holding, capturing and paying out the pro's accepted arrangements, and households were not told. A pause is listing-only by the terms and stays so.

Fixed in: src/features/cleaners/actions.ts: Reject marks each accepted arrangement ended, cancels its visits still to come at no cost and emails both sides; the admin's pro page says so before and after. Test in tests/e2e/security.spec.ts.

### Ask-and-withdraw cycles let one household send a chosen pro about 480 emails a day

The only budget was ten asks an hour per account, in memory; withdrawing was unlimited and freed the pair to be asked again.

Fixed in: src/features/introductions/actions.ts and queries.ts: at most three requests a week from one household to one pro, counted from the introductions table, withdrawn ones included. Test in tests/e2e/security.spec.ts.

### Expired sign-in and confirmation emails hold the head of the outbox retry batch

flushOutbox cut its batch to the fifty oldest rows by the widest age and only then skipped link emails past their own lifetime, so fifty of them (written while no mail key was set, or during a long provider refusal) held back everyone else's retries for up to three days.

Fixed in: src/server/mail/policy.ts retryableWhere (each kind's age in the SQL, before the cut), used by send.ts. Tests in src/server/mail/policy.test.ts, which fail against the old filter.

Left for a later run: hold retries and Stripe calls that a signed-in user's actions set off outside the payment round (deferred by the critic); the server error log written from anonymous requests and unbounded fields on a pro's profile (out of scope). The hardening notes are in the run's REPORT.md.

