# Fixture

Vetted, self-employed pros in south-west Birmingham, Sutton Coldfield and Solihull: regular cleaning, deep and end-of-tenancy cleans, ironing, handyman jobs, flat-pack assembly, gardening and window cleaning, as a fixed recurring slot or a one-off visit. A household picks the service and its slot, sees who covers its district and is free then, and asks one. The pro accepts or declines. The price is published with the pro's share beside it.

![The landing page: one search bar for the service and postcode, then what every pro has been checked for](docs/landing.png)

| A household's ranked list for one service and its slot | The page that recruits pros |
|---|---|
| ![Handymen free for B15, each with the one-visit price and the pro's share](docs/find.png) | ![Join as a pro: an earnings calculator at the pro's own rate](docs/for-pros.png) |

The product decisions are in `PRODUCT.md`, the visual and interaction contract in `DESIGN.md`, the stack and its reasons in `STACK.md`. The market research that led here is in `research/`, including the October 2026 study of home-services marketplaces in the US, Poland, Ukraine and Russia, the Birmingham channels for households and pros, and the 56-step launch plan (`research/home-services-design-and-channels.md`).

## Run it

Needs Node 22.13 or later.

```
npm install
npm run seed -- --reset     # a realistic pilot: 40 cleaners and 16 trade pros, 60 households, 82 introductions
npm run dev
```

Card payments run on Stripe Connect in test mode when the Stripe keys in `.env.example` are set, and on an offline test double when they are not: the card form then offers Stripe's test cards, and a pro's payouts onboarding is a one-button stand-in. Test accounts and their passwords are in `scripts/seed.ts`: a household in B15 with no introductions yet, to run the primary task from the start; a cleaner with two requests waiting, to accept or decline; and the admin, for the board. Sign-up never makes an admin; to make your own address one, run `npm run admin:create -- you@example.com` and type a password when it asks.

## Check it

```
npm run typecheck
npm run lint
npm test                    # matching, pricing, services, visits, the Stripe gateway and its test double, markdown, postcodes, money, rate limits, emails
npm run gates               # the build-web-app token and slop gates
npm run test:e2e            # the primary task, sign-up and sign-in, card payments, the account emails, and the security review's findings, end to end (needs the seed and a Chromium: npx playwright install chromium)
```

Next runs one `next dev` per folder. With `npm run dev` already up, point the end-to-end run at it with `E2E_BASE_URL=http://localhost:3000 npm run test:e2e`; otherwise Playwright starts its own server on port 3210. If pages under `next dev` reload in a loop, stop the server, delete `.next` and start it again: a stale Turbopack cache does that.

Without `RESEND_API_KEY` in `.env.local` emails are printed in the dev server's terminal and kept in `email_outbox`; signed in as the admin, `/admin/emails` lists them.

The look of the ink and quiet bands is one setting: `BACKDROP=halftone` (the default), `graphite`, `paper` or `none` in `.env.local`; the three are in `docs/backdrops/` and described in `DESIGN.md`. Sign-in providers that are not set up yet show as greyed-out buttons in development only.

`/states` shows every primitive in every state in development. Signed in as the admin, `/admin/dashboard` has the numbers and `/admin/blog` writes and publishes guides; `/pricing` publishes the fee formula, and `/sitemap.xml` and `/robots.txt` are generated.

## Ship it

See `deploy/README.md`. It is a plain `npm run build` and `npm start` on a loopback port, with the SQLite file at `DATABASE_PATH`.

## Shape

```
src/app            routes only: page, layout, error, loading, not-found
src/features       auth, households, cleaners (the pros), introductions, visits, payments, admin, blog: schema, queries, actions, components
src/components     the eight primitives, the tick, the shells
src/lib            services, pricing, visits, postcode, slots, money, dates, districts, brand
src/server         env, database, migrations, sessions, passwords, the payment gateway, the payment round
src/styles         tokens.css, the only file that names a colour
scripts/seed.ts    the pilot dataset
tests/e2e          Playwright
```
