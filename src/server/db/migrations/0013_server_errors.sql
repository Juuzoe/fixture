-- Errors the server caught while answering a request or running the ten-minute job, for /admin/health
-- (PRODUCT.md, Site health, as built 14 November 2026). One row per kind of error: where it happened and what it said.
-- Nothing about who asked: `route` is the page's pattern (/introductions/[id]), never the address that was requested,
-- and `message` has anything shaped like an email address or a phone number taken out before it is stored.
CREATE TABLE server_errors (
  id       TEXT PRIMARY KEY,
  source   TEXT NOT NULL,
  route    TEXT NOT NULL DEFAULT '',
  message  TEXT NOT NULL,
  digest   TEXT NOT NULL DEFAULT '',
  count    INTEGER NOT NULL DEFAULT 1,
  first_at TEXT NOT NULL,
  last_at  TEXT NOT NULL
);
-- The same error again adds to its row's count.
CREATE UNIQUE INDEX server_errors_kind ON server_errors(source, route, message);
CREATE INDEX server_errors_last ON server_errors(last_at);
