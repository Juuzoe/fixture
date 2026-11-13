# STACK.md

| Layer | Choice | Why this, here |
|---|---|---|
| Framework | Next.js 16.4, App Router, Turbopack | One deploy carries the public landing page (needs SEO and server rendering) and the authenticated app with server actions. The house deploy shape on the VPS is a Node service on a loopback port, which `next start` is. |
| Styling | Tailwind v4 through `@tailwindcss/turbopack`, framework palette deleted (`--color-*: initial`), tokens as CSS custom properties in `src/styles/tokens.css` | Utilities for layout speed; the deletion makes `bg-blue-500` fail the build so every colour is a token from DESIGN.md. |
| Components | Eight primitives written here: button, field, select, dialog (native `<dialog>`), table, status, feedback, skeleton | The design is far from the shadcn shape (yellow black-text accent, 6px radius, no shadows), so an install would be overwritten line by line. The platform covers dialog, popover and details. |
| Icons | `@tabler/icons-react`, named imports | One set at one stroke width; tree-shaken per icon. The tick and the hallmark logo are the only marks drawn here; the logo is generated from Bricolage Grotesque outlines by scripts/brand/build_mark.py. |
| Data | Server components read; server actions write; no client fetching library | Every read is a server render and every list state lives in the URL. There are no client-side polling reads in v1. |
| Forms | Native `<form>` + server actions with `useActionState`; one zod schema per feature shared by client hints and server parse | Largest form has nine fields. The server parses every submission regardless of the client. |
| Validation | zod 4 | One schema module per feature, imported on both sides, so client and server cannot drift. |
| Auth | Own sessions table, Lucia-style: 32-byte random token, SHA-256 at rest, 30-day sliding expiry, `httpOnly secure sameSite=lax` cookie; passwords with Node `crypto.scrypt` (N=16384, r=8, p=1) and `timingSafeEqual` | Email and password, plus Google and Apple through their OpenID Connect code flows (state and nonce, PKCE for Google, a signed client secret for Apple, a plain `fetch`, no auth library; matched on the provider's own id in `user_identities`); that is the case the Credentials flow of NextAuth fights; the confirmation and reset links are this table's own hashed tokens. Node's scrypt is a standard KDF, not hand-rolled crypto. Every mutation calls `requireUser(role)` first. |
| DB | SQLite through `node:sqlite` (`DatabaseSync`), raw SQL, migrations as numbered files applied at boot, file at `DATABASE_PATH` | Five tables, one process, one server. Embedded SQLite is the under-chosen right answer. Needs Node 22.13 or later. |
| Fonts | `next/font/google`: Bricolage Grotesque, Atkinson Hyperlegible | Self-hosted at build, no third-party request at runtime, no layout shift. |
| Dates | ISO 8601 UTC strings in SQLite; `Intl.DateTimeFormat` with `Europe/London` to display and to place visit windows (`src/lib/visits.ts`) | The only calendar arithmetic is a visit's window in London time across the clock changes: a dozen lines over `Intl`, tested either side of them. |
| Money | Integer pence everywhere; one `formatPence` helper | Floating-point money is a bug waiting for a 2.5-hour booking. |
| Testing | `node:test` for matching, postcode and money; Playwright for one end-to-end run of the primary task | One real path through "find, ask, accept" is worth more than component tests. |
| Payments | Stripe Connect Express through the `stripe` SDK (server) and `@stripe/stripe-js` (the Payment Element and 3D Secure in the browser), test mode only. `src/features/payments/gateway.ts` is the seam, with `stripe-gateway.ts` and an offline `test-double.ts` behind it | The research makes Connect a launch blocker. The SDK verifies webhook signatures, sends idempotency keys and types every object of the pinned API version; Stripe.js keeps card numbers off Fixture's server. The double runs the same flows with no network, which is how the end-to-end tests run. |
| Jobs | One in-process timer started by `src/instrumentation.ts`: the payment round every ten minutes, plus a button on /admin | One Node process on one server, so no queue and no cron. Each visit's money moves under a per-visit lock and an idempotency key, so a round, a webhook and a button never act twice. |
| Deploy | server-kit: `new-app fixture <domain> 3200 --health /api/health`, `npm ci && npm run build`, `npm start`; `DATABASE_PATH=/var/lib/fixture/app.db` | Matches the shape every other product on the VPS has. |

## Not installing
| Rejected | Because |
|---|---|
| Prisma / Drizzle | Five tables and a dozen queries. A migration runner is 30 lines. |
| NextAuth / Auth.js | Credentials-only sign-in is its worst-supported path. |
| Clerk / Supabase Auth | Zero-cost pilot; no external identity, no second system to keep in sync. |
| shadcn/ui | Would be overwritten variable by variable; see Components. |
| react-hook-form | No form has async validation or more than nine fields. |
| TanStack Query / SWR | No client-side reads. |
| date-fns / dayjs | `Intl` formats; nothing computes calendars. |
| lucide-react | Second icon set; one is enough. |
| Resend SDK / Nodemailer | Plain-text transactional email only: `src/server/mail/send.ts` calls Resend's HTTP API with `fetch`, with the outbox row's id as the idempotency key, and keeps every email in `email_outbox` for retries and the admin. |
| Analytics or session replay | Nothing in the critical path during a pilot; the admin board is the analytics. |
| `middleware.ts` / `proxy.ts` | Redirects happen in the server layouts where the session is already resolved; the security boundary is `requireUser` inside each action and page. |

Rule: a row with an empty "why" does not get installed.
