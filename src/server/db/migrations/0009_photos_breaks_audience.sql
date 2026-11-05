-- A pro's photo. The file sits next to the database (photos/<user id>.webp); the version changes with every upload, so
-- the photo's address changes too and a browser can keep each one for good. NULL: no photo, initials instead.
ALTER TABLE cleaner_profiles ADD COLUMN photo_version INTEGER;

-- A break the pro takes: no new requests up to and including this date. Regulars and booked visits carry on.
ALTER TABLE cleaner_profiles ADD COLUMN away_until TEXT;

-- Where an account came from: what the person ticked at sign-up ("How did you hear about Fixture?"), and the first visit's
-- source, copied from the events below when the browser had agreed to analytics.
ALTER TABLE users ADD COLUMN heard_from TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN first_source TEXT NOT NULL DEFAULT '';

-- Visits and searches, recorded only for browsers that said yes to analytics cookies (privacy page). No IP address, no
-- full postcode and no user-agent string: a district, a device class and where the visit came from.
CREATE TABLE events (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  at         TEXT NOT NULL,
  name       TEXT NOT NULL,
  visitor_id TEXT NOT NULL,
  user_id    TEXT REFERENCES users(id) ON DELETE SET NULL,
  path       TEXT NOT NULL DEFAULT '',
  source     TEXT NOT NULL DEFAULT '',
  medium     TEXT NOT NULL DEFAULT '',
  campaign   TEXT NOT NULL DEFAULT '',
  device     TEXT NOT NULL DEFAULT '',
  district   TEXT NOT NULL DEFAULT '',
  service    TEXT NOT NULL DEFAULT ''
);
CREATE INDEX events_by_name_at ON events(name, at);
CREATE INDEX events_by_visitor ON events(visitor_id, at);
CREATE INDEX events_by_user ON events(user_id);

-- One-off copies into the admin's content store (src/cms): the blog's posts moved there, and this records that it happened
-- so a post deleted in the admin is not brought back on the next start.
CREATE TABLE cms_imports (
  name TEXT PRIMARY KEY,
  at   TEXT NOT NULL
);
