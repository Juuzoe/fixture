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
ssh vps app-env fixture RESEND_API_KEY
ssh vps app-env fixture MAIL_FROM="Fixture <hello@<domain>>"
```

Without `RESEND_API_KEY` no email leaves the server: booking confirmations and password-reset links wait as `pending` rows in `email_outbox`. `MAIL_FROM` must be on a domain verified with the provider.

`ADMIN_EMAILS` is asked for unseen. The first account created with that email is the admin.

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
