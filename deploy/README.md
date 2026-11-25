# Deploying Fixture

Fixture is a Next.js 16 app with a SQLite database in one file. It fits the server kit's shape with no release script of its own.

Needs Node 22.13 or later on the server (for `node:sqlite`).

Live on the VPS at 169.58.202.198 as `fixture.jlocate.com`, port 3200, since 4 November 2026. The name is an A record for `fixture` in jlocate.com's DNS at Namecheap. The first address, `fixture.169-58-202-198.sslip.io`, redirects to it, so links shared before the move still work; both are in `/etc/caddy/sites/fixture.caddy`.

## First time

```
ssh vps new-app fixture <domain> 3200 --health /api/health --build "npm ci --include=dev && npm run build" --start "npm start"
ssh vps install -d -m 700 -o fixture -g fixture /var/lib/fixture
```

The build runs with `NODE_ENV=production`, under which `npm ci` leaves out the devDependencies the build needs (Tailwind, TypeScript), hence `--include=dev`. The data folder is made by hand because the build opens the database to prerender pages, before the service has ever started and made it. `npm start` listens on 127.0.0.1 only: the service's sandbox cannot list network interfaces, which `next start` otherwise does to print a network address.

Then the deploy key and clone as the kit's README describes, and the settings:

```
ssh vps app-env fixture DATABASE_PATH=/var/lib/fixture/app.db
ssh vps app-env fixture NEXT_PUBLIC_APP_URL=https://<domain>
ssh vps app-env fixture RESEND_API_KEY
ssh vps app-env fixture MAIL_FROM="Fixture <hello@<domain>>"
```

Two more, both plain values. The address people write to is shown in the footer, the privacy notice and every email, and is read at build like the site's own address; until it is set the pages show `hello@fixture.example`, which receives nothing. And a live server will not start with no Stripe key unless it is told the stand-in is meant (see Payments below):

```
ssh vps app-env fixture NEXT_PUBLIC_SUPPORT_EMAIL=hello@<domain>
ssh vps app-env fixture PAYMENTS=test-double      # only until the Stripe keys are in; remove it when they are
```

Signed in as the admin, `/admin/health` (Site health) lists which of these settings are still missing, each with its command, and every error the server has caught in the last 30 days: where it happened, what it said, how many times, and the reference the error page showed. The full trace of each is in `journalctl -u fixture` on the server.

The site is closed to search engines until you open it. One setting does it, read at build, so release after it:

```
ssh vps app-env fixture SEARCH_INDEXING=1
```

Open, the home page, For pros, Pricing, each service's page, the guides, the terms and the privacy notice can be indexed. Find a pro, profiles, the sign-in pages and every signed-in page stay out of search: each carries `noindex` in a header and on the page, and `robots.txt` asks crawlers not to fetch the signed-in areas.

Without `RESEND_API_KEY` no email leaves the server: every email waits as a `pending` row in `email_outbox`, readable on /admin/emails, and the ones still worth sending go out within ten minutes of the key being set. `MAIL_FROM` must be on a domain verified in Resend: add the SPF and DKIM records it gives you to the domain's DNS, and a DMARC record (`v=DMARC1; p=none; rua=mailto:<you>`) so the big inboxes accept it. `NEXT_PUBLIC_APP_URL` is the address every link in an email points at.

Google sign-in is off until `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are set (`ssh vps app-env fixture GOOGLE_CLIENT_ID`, then the secret). In Google Cloud, create an OAuth client of type Web application, set up the consent screen (scopes `openid`, `email`, `profile`), and add `<NEXT_PUBLIC_APP_URL>/api/auth/google/callback` as an authorised redirect URI. While the consent screen is in Testing, only the test users you list can sign in. A Google sign-in joins an existing account only when Google runs the mailbox (gmail.com, or a Workspace domain matching the address); admins cannot use it.

Two things on the server that the app cannot do for itself, from the security audit of 15 November 2026. Cap request bodies in Caddy, so nothing larger than an upload reaches the app: in `/etc/caddy/sites/fixture.caddy`, inside the site block, `request_body { max_size 30MB }`, then `systemctl reload caddy`. And keep Caddy's default of replacing a client's own `X-Forwarded-For`, `X-Forwarded-Host` and `X-Forwarded-Proto`: the rate limits and the admin's origin check read them.

Card payments run on Stripe, in test mode with test keys and for real with live keys. Without the three Stripe settings they run on the offline test double, which charges nothing; the card form says so.

```
ssh vps app-env fixture STRIPE_SECRET_KEY
ssh vps app-env fixture NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
ssh vps app-env fixture STRIPE_WEBHOOK_SECRET
```

Use test keys (`sk_test_`, `pk_test_`) or live keys (`sk_live_`, `pk_live_`) as a set, with signing secrets from the same mode. In the Stripe dashboard, in the mode of the keys, add two webhook endpoints at `https://<domain>/api/stripe/webhook`: one for your account's events (`payment_intent.*`, `setup_intent.succeeded`) and one for connected accounts' events (`account.updated`). Give both signing secrets, comma-separated, as `STRIPE_WEBHOOK_SECRET`. The publishable key is read at build time, so release after setting it.

The payment round runs inside the app every ten minutes; there is no cron to set up.

Cards and payout accounts saved while the app ran on the test double exist only in the double's ledger. After switching a database to Stripe keys, households save their card again on Your home and pros set up payouts again; until then their visits show as not confirmed.

```
ssh vps app-release fixture
```

The first request runs the migrations. `/api/health` answers 200 once the app's database and Payload's (the blog and the admin) both answer and no email has waited in the outbox for over an hour while a provider key is set; otherwise 503, with `database`, `cms` and `outbox` saying which.

## The admin

The admin is Payload, at /admin, and signs in through the site: there is no second password. Payload keeps its own SQLite file, `cms.db`, and the pictures uploaded to it, `media/`, in the database's folder, beside `app.db` and the pros' photos (`photos/`). `npm run build` runs Payload's migrations first (`payload migrate`), so a release brings `cms.db` up to date before any page is built; a changed collection needs `npm run cms:migration -- <name>` and `npm run cms:types` in the checkout, committed with it.

Payload signs its own tokens with `PAYLOAD_SECRET`. Unset, it makes a random one once and keeps it in `payload-secret` in the same folder, which is enough: the admin's sign-in is the site's session, not Payload's token. To set one anyway:

```
ssh vps app-env fixture PAYLOAD_SECRET
```

The first start copies the guides from the old `posts` table into Payload, once.

Sign-up on the site only ever makes households and pros. The admin is made on the server, from the app's checkout, as the user the service runs as, with the same `DATABASE_PATH`:

```
ssh -t vps
DATABASE_PATH=/var/lib/fixture/app.db npm run admin:create -- you@example.com --name "Your name"
```

It asks for the password twice without showing it (12 characters or more). Run it again to replace a forgotten password. If the address already has a household or pro account, it says so and changes nothing unless you type `yes`; the account then becomes the admin with the new password, and every session it had is signed out, so whoever signed up with your address first loses it.

Servers set up before this change may still have `ADMIN_EMAILS` in `/etc/fixture.env`. Nothing reads it any more, so it grants nothing; delete the line and make the admin as above.

## Every release after

```
ssh vps app-release fixture
```

## If the server cannot fetch from GitHub

`app-release` starts with `git fetch origin` as `fixture`, using the read-only deploy key in `/srv/fixture/.ssh`. If GitHub refuses that key the release stops at "Fetching" and nothing on the server changes. It happened on 14 November 2026: GitHub had flagged the account, so the key still signed in (`ssh -T git@github.com` answered "Hi Juuzoe/fixture!") while every fetch answered "Repository not found". To see which it is:

```
ssh vps "sudo -u fixture git -C /srv/fixture/repo ls-remote origin main"
```

Until GitHub answers again, a release can go from any checkout that has the commit. A bundle is the branch and its history in one file, and git fetches from it as from a remote:

```
git bundle create fixture-main.bundle main
scp fixture-main.bundle vps:/srv/fixture/main.bundle
ssh vps "chown fixture:fixture /srv/fixture/main.bundle && sudo -u fixture git -C /srv/fixture/repo config remote.origin.url /srv/fixture/main.bundle"
ssh vps app-release fixture
ssh vps "sudo -u fixture git -C /srv/fixture/repo config remote.origin.url git@github.com:Juuzoe/fixture.git && rm /srv/fixture/main.bundle"
```

Run the last line whether or not the release went through: it points the clone back at GitHub. As of 14 November 2026 this has not been used on the server; fetching from a bundle was rehearsed on a copy of the repository only.

## Backups

`/var/lib/fixture` is inside the nightly `app-backup`: `app.db`, Payload's `cms.db`, the uploads in `media/` and the pros' photos in `photos/`. SQLite runs in WAL mode; the `-wal` file next to it is part of the database until a checkpoint, so restore both or run `PRAGMA wal_checkpoint` before copying by hand.

### The off-site copy

Backups on the VPS do not survive losing the VPS, so `deploy/offsite-backup.sh` sends each night's backup to an S3-compatible bucket at a provider other than the VPS's host, in a UK or EU region (the privacy notice says data stays in the UK or EEA).

- **Destination:** the bucket named in `OFFSITE_BUCKET`, under `fixture/`, as `fixture-YYYY-MM-DD.tar.age`. Each file is the whole backup folder, tarred and encrypted with `age` to a public key before it leaves the server; the private key is kept by the owner off the server (password manager plus a printed copy), so the bucket's provider can read nothing.
- **Schedule:** daily at 04:30 server time, an hour after `app-backup` (03:30). The script refuses to upload a backup older than 36 hours, so a night where `app-backup` failed shows as a failed job, not as a stale copy.
- **Retention:** 30 days off-site (`OFFSITE_RETENTION_DAYS`); the script deletes older uploads each run. On the VPS, 14 days as before.

Set up once. Needs `age` and `rclone` on the server. Create the bucket and a key limited to it, and make an age key pair elsewhere (`age-keygen`; keep the private key, give only the `age1...` public key to the server). Put the settings in a root-only file, `/etc/fixture-offsite.env` (mode 600), one `NAME=value` per line: `OFFSITE_BUCKET`, `OFFSITE_ENDPOINT`, `OFFSITE_ACCESS_KEY_ID`, `OFFSITE_SECRET_ACCESS_KEY`, `OFFSITE_AGE_RECIPIENT`, `BACKUP_DIR` (where `app-backup` writes). Then copy the script to `/usr/local/bin/fixture-offsite-backup` and schedule it:

```
ssh vps "install -m 755 /srv/fixture/repo/deploy/offsite-backup.sh /usr/local/bin/fixture-offsite-backup"
ssh vps "echo '30 4 * * * root set -a; . /etc/fixture-offsite.env; set +a; /usr/local/bin/fixture-offsite-backup 2>&1 | logger -t fixture-offsite' > /etc/cron.d/fixture-offsite"
```

Try it once by hand (`ssh vps "set -a; . /etc/fixture-offsite.env; set +a; fixture-offsite-backup"`) and check the file is in the bucket before relying on it.

**Restore** (the VPS is lost or the data is damaged), from any machine that has `age`, `rclone` and the private key:

1. List the copies and pick one: `rclone ls :s3:<bucket>/fixture --s3-endpoint <endpoint> --s3-provider Other --s3-access-key-id <id> --s3-secret-access-key <secret>`. Download it the same way with `rclone copyto :s3:<bucket>/fixture/fixture-<date>.tar.age ./backup.tar.age ...`.
2. Decrypt and unpack: `age -d -i <private-key-file> backup.tar.age | tar -x`. This gives the dated backup folder holding `app.db` (and its `-wal` if it was copied), `cms.db`, `media/` and `photos/`.
3. On a new or repaired server, set it up as in First time, then stop the app: `ssh vps systemctl stop fixture`.
4. Copy the files into `/var/lib/fixture`, owned by `fixture`, mode 700 on the folder: `scp -r <folder>/* vps:/var/lib/fixture/` then `ssh vps chown -R fixture:fixture /var/lib/fixture`. Delete any stale `app.db-wal` and `app.db-shm` there that did not come from the backup.
5. Start it: `ssh vps systemctl start fixture`, and check `/api/health` answers 200 and that a recent booking shows in the admin.
6. Do a test restore like this to a scratch folder every quarter, so the key and the steps are known to work.

## A demo on Vercel

Vercel keeps no disk between servers, so there Fixture runs as a demo that resets, not as the pilot. The build (`vercel.json`) seeds a database, folds it into one file with `scripts/demo-db.ts` and ships it with every route; each server copies it to `/tmp` when it starts and works on its copy. Sign-ups and bookings last only as long as that server, and two servers do not see each other's. The admin's content store (Payload's `cms.db`) is made fresh in `/tmp` the same way and copies the seeded guides in when it first starts; pictures uploaded in the admin there vanish with the server. The payment round runs only while a server is up. Anything real goes on the VPS, above.

The project's Production settings:

```
DATABASE_PATH=/tmp/fixture.db
DATABASE_TEMPLATE=data/demo.db
NEXT_PUBLIC_APP_URL=https://<the project's vercel.app address>
```

With no Stripe or Resend keys, payments run on the test double and emails only reach /admin/emails. The seeded accounts in `scripts/seed.ts` work there, the demo admin included, so anyone who can read the repository can sign in as it.

Every page opens with a one-line test-version notice (`src/components/test-notice.tsx`), shown whenever `DATABASE_TEMPLATE` is set. Opened, it tells testers how to book as a household with the test cards, and gives the seeded pro's sign-in (`src/lib/demo.ts`) so they can answer requests, since a pro who signs up on the demo is never vetted.

From the checkout, `npx vercel login` once, then `npx vercel deploy --prod`. `.vercelignore` keeps the local database and working folders out of the upload. `NEXT_PUBLIC_APP_URL` is read at build, so deploy again after changing it.

## Seeding a demo

Never on production. Locally:

```
npm run seed -- --reset
```
