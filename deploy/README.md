# Deploying Fixture

Fixture is a Next.js 16 app with a SQLite database in one file. It fits the server kit's shape with no release script of its own.

Needs Node 22.13 or later on the server (for `node:sqlite`).

## First time

```
ssh vps new-app fixture <domain> 3200 --health /api/health --build "npm ci && npm run build" --start "npm start"
```

Then the deploy key and clone as the kit's README describes, and the settings:

```
ssh vps app-env fixture DATABASE_PATH=/var/lib/fixture/app.db
ssh vps app-env fixture NEXT_PUBLIC_APP_URL=https://<domain>
ssh vps app-env fixture ADMIN_EMAILS
```

`ADMIN_EMAILS` is asked for unseen. The first account created with that email is the admin.

Card payments run on Stripe in test mode. Without the three Stripe settings they run on the offline test double, which charges nothing; the card form says so.

```
ssh vps app-env fixture STRIPE_SECRET_KEY
ssh vps app-env fixture NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
ssh vps app-env fixture STRIPE_WEBHOOK_SECRET
```

All three are test keys (`sk_test_`, `pk_test_`); `src/server/env.ts` refuses live ones until Valten Studio Ltd is registered. In the Stripe dashboard, in test mode, add two webhook endpoints at `https://<domain>/api/stripe/webhook`: one for your account's events (`payment_intent.*`, `setup_intent.succeeded`) and one for connected accounts' events (`account.updated`). Give both signing secrets, comma-separated, as `STRIPE_WEBHOOK_SECRET`. The publishable key is read at build time, so release after setting it.

The payment round runs inside the app every ten minutes; there is no cron to set up.

Cards and payout accounts saved while the app ran on the test double exist only in the double's ledger. After switching a database to Stripe keys, households save their card again on Your home and pros set up payouts again; until then their visits show as not confirmed.

```
ssh vps app-release fixture
```

The first request runs the migrations. `/api/health` answers 200 once the database is open.

## Every release after

```
ssh vps app-release fixture
```

## Backups

`/var/lib/fixture/app.db` is inside the nightly `app-backup`. SQLite runs in WAL mode; the `-wal` file next to it is part of the database until a checkpoint, so restore both or run `PRAGMA wal_checkpoint` before copying by hand.

## Seeding a demo

Never on production. Locally:

```
npm run seed -- --reset
```
