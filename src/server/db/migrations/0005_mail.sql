-- Every email Fixture sends is written here first, so a failed or unconfigured send can be seen and retried,
-- and the unique (kind, ref) stops a booking confirmation going out twice.
CREATE TABLE email_outbox (
  id         TEXT PRIMARY KEY,
  to_email   TEXT NOT NULL,
  subject    TEXT NOT NULL,
  body       TEXT NOT NULL,
  kind       TEXT NOT NULL,
  ref        TEXT NOT NULL DEFAULT '',
  status     TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed')),
  error      TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  sent_at    TEXT
);
CREATE UNIQUE INDEX email_one_per_ref ON email_outbox(kind, ref) WHERE ref <> '';
CREATE INDEX email_by_status ON email_outbox(status, created_at);

-- Only the SHA-256 of a reset token is stored, as with sessions.
CREATE TABLE password_resets (
  token_hash TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  used_at    TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX password_resets_by_user ON password_resets(user_id, created_at);
