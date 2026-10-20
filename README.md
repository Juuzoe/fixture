# Fixture

Vetted, self-employed cleaners for a fixed weekly or fortnightly slot in south-west Birmingham, Sutton Coldfield and Solihull. A household names its slot, sees who covers its district and is free then, and asks one. The cleaner accepts or declines. The price is published with the cleaner's share beside it.

![The landing page: the price split and a cleaner tile scored by the real matcher](docs/landing.png)

| A household's ranked list for its slot | The admin's board |
|---|---|
| ![Cleaners free for B15, each with the weekly price and the cleaner's share](docs/find.png) | ![Profiles to vet and requests waiting over two days](docs/admin-board.png) |

The product decisions are in `PRODUCT.md`, the visual and interaction contract in `DESIGN.md`, the stack and its reasons in `STACK.md`. The market research that led here is in `research/`.

## Run it

Needs Node 22.13 or later.

```
npm install
npm run seed -- --reset     # a realistic pilot: 40 cleaners, 60 households, 80 introductions
npm run dev
```

Test accounts and their passwords are in `scripts/seed.ts`: a household in B15 with no introductions yet, to run the primary task from the start; a cleaner with two requests waiting, to accept or decline; and the admin, for the board. Set `ADMIN_EMAILS` in `.env.local` (see `.env.example`) to make your own sign-up the admin.

## Check it

```
npm run typecheck
npm run lint
npm test                    # matching, postcodes, money
npm run gates               # the build-web-app token and slop gates
npm run test:e2e            # the primary task, end to end (needs the seed and a Chromium: npx playwright install chromium)
```

`/states` shows every primitive in every state in development.

## Ship it

See `deploy/README.md`. It is a plain `npm run build` and `npm start` on a loopback port, with the SQLite file at `DATABASE_PATH`.

## Shape

```
src/app            routes only: page, layout, error, loading, not-found
src/features       auth, households, cleaners, introductions, admin: schema, queries, actions, components
src/components     the eight primitives, the tick, the shells
src/lib            postcode, slots, money, dates, districts, brand
src/server         env, database, migrations, sessions, passwords
src/styles         tokens.css, the only file that names a colour
scripts/seed.ts    the pilot dataset
tests/e2e          Playwright
```
