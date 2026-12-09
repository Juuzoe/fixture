# Fixture

Fixture is a booking marketplace for home services in south-west Birmingham, Sutton Coldfield and Solihull. Households book vetted, self-employed pros for cleaning, ironing, handyman jobs, flat-pack assembly, gardening and windows, weekly or one-off. I built it on my own as a client project between October and December 2026.

**Demo:** https://fixture-demo.vercel.app

The demo runs on made-up pros, households and bookings. Its forms save nothing, it charges no card and it sends no email.

![The home page with one search for the service and postcode](docs/screenshots/home-desktop.png)

## Why it was built

Fixture was built for households whose cleaner stops turning up. The idea was to give a household the same local pro every week and to find cover when a visit falls through. It made its money from a published fee on top of the pro's own rate, and pros paid nothing.

## What I shipped

- Search by service, postcode and time of day, with pros ranked by distance and by who is free in the household's windows.
- Pro profiles that split each price into the pro's share and Fixture's fee.
- Booking requests, where a household asks a pro for a slot and the pro accepts or declines.
- Card payments on Stripe Connect Express, with a hold placed before each visit and captured after it.
- Cancellation rules. A late cancellation by the household pays the pro half, and a cancellation by the pro refunds the household in full.
- Pro onboarding and vetting, with an in-person check before a pro is listed.
- An admin with a matching board, a list of visits, an email log, error reports and a content editor for guides.
- Guides, a public page that explains the fee, a privacy notice and terms.

| Search results | A pro's profile on a phone |
|---|---|
| ![Cleaners free in B15, each with the visit price and the pro's share](docs/screenshots/find-desktop.png) | ![A pro's profile with the price and the button to book](docs/screenshots/pro-phone.png) |

| How the fee works | A service page on a phone |
|---|---|
| ![The published fee formula](docs/screenshots/pricing-desktop.png) | ![The cleaning service page](docs/screenshots/service-phone.png) |

## Stack

- Next.js 16 and React 19, server-rendered, with server actions for every form.
- SQLite through Node's built-in `node:sqlite`, with plain SQL migrations.
- My own sessions and scrypt password hashing, plus Google sign-in.
- Payload CMS for the guides, sharing the site's sign-in.
- Stripe Connect Express for card holds and pro payouts.
- Resend for email, behind an outbox that retries.
- Tailwind CSS 4.
- 226 unit tests on Node's test runner, Playwright for the main journeys, and k6 load tests.
- A VPS behind Caddy, run by systemd. The demo runs on Vercel.

## Decisions

The card is held before each visit. Bank transfer is the riskiest pattern under UK payment rules, and a weekly clean needs a fresh payment each time. A background job places a hold days ahead of each visit and captures it once the visit's window has closed. Money stays in processing for a week, so a refund is still possible. With no Stripe key the same job runs against an offline test double that moves no money, so every payment path can be tested without a network.

The fee is public. It is worked out per booking from the job, demand, supply and the pro's rate, and the formula is on a public page. Every price on the site shows the pro's share beside it.

The database is one SQLite file on the server's disk, which is enough for one city and simple to back up. Node 22 ships SQLite, so the database layer has no native dependency.

Nobody can become an admin by signing up, admins are made by a script on the server.

The pages that list pros by name stay closed to search engines, while the service pages and guides can open.

Reviews sit behind a switch. They were collected from the start and kept off the public pages until a check against the Online Safety Act was done.

Sign-in, sign-up and password reset answer the same way and take the same time whether or not an address has an account, so they give nothing away.

## The hard parts

- Timing card holds. A hold lapses after about a week, so the payment round has to time each one, renew the ones that lapse and tell the household in time when a card fails.
- Running Payload's admin beside the site's own sessions, so the admin signs in once.
- Releasing when GitHub refused the server's deploy key. I moved releases to a git bundle copied to the server.
- Keeping the Vercel demo safe. It opens its seeded database read-only, so SQLite itself refuses any write.

## Status

Fixture was a client project, built to launch stage and live from November 2026. Payments stayed in Stripe test mode until a limited company was registered, and no pros were onboarded, so no booking was ever made. The client didn't take it further and it was retired on 8 December 2026. I have left the client's details out, and the code and this demo stay up as a portfolio piece.

## Run it locally

Needs Node 22.13 or later.

```
npm install
npm run seed -- --reset
npm run dev
```

The seed fills the database with made-up pros, households and bookings. The test accounts are in `scripts/seed.ts`. Without Stripe keys, payments run on the offline test double.

```
npm run typecheck
npm run lint
npm test
npm run test:e2e
```

The hosting notes are in `deploy/README.md`.
