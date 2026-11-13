-- A sign-in provider's own id for a person (the "sub" claim), kept the first time they sign in with it.
-- Later sign-ins are matched on it, not on the email address: an address can change hands, the id cannot.
CREATE TABLE user_identities (
  provider   TEXT NOT NULL,
  subject    TEXT NOT NULL,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  PRIMARY KEY (provider, subject)
);
CREATE INDEX user_identities_by_user ON user_identities(user_id);
