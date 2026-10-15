# Deploying Bostin

Bostin is a Next.js 16 app with a SQLite database in one file. It fits the server kit's shape with no release script of its own.

Needs Node 22.13 or later on the server (for `node:sqlite`).

## First time

```
ssh vps new-app bostin <domain> 3200 --health /api/health --build "npm ci && npm run build" --start "npm start"
```

Then the deploy key and clone as the kit's README describes, and the settings:

```
ssh vps app-env bostin DATABASE_PATH=/var/lib/bostin/app.db
ssh vps app-env bostin NEXT_PUBLIC_APP_URL=https://<domain>
ssh vps app-env bostin ADMIN_EMAILS
```

`ADMIN_EMAILS` is asked for unseen. The first account created with that email is the admin.

```
ssh vps app-release bostin
```

The first request runs the migrations. `/api/health` answers 200 once the database is open.

## Every release after

```
ssh vps app-release bostin
```

## Backups

`/var/lib/bostin/app.db` is inside the nightly `app-backup`. SQLite runs in WAL mode; the `-wal` file next to it is part of the database until a checkpoint, so restore both or run `PRAGMA wal_checkpoint` before copying by hand.

## Seeding a demo

Never on production. Locally:

```
npm run seed -- --reset
```
