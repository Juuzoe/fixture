-- An address is confirmed when its owner opens the link sent to it, or resets the password through it.
-- Accounts from before this have none; they are asked to confirm like a new one.
ALTER TABLE users ADD COLUMN email_verified_at TEXT;

-- Only the SHA-256 of a link's token is stored, as with sessions and password resets.
CREATE TABLE email_verifications (
  token_hash TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  used_at    TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX email_verifications_by_user ON email_verifications(user_id, created_at);
