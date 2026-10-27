-- Gaps closed before the first paid booking: password reset, outgoing email record, pros' tax details, right-to-work evidence.

-- Only the SHA-256 of a reset token is stored, as with sessions.
CREATE TABLE password_resets (
  token_hash TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  used_at    TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX password_resets_by_user ON password_resets(user_id);

-- Every email the app tried to send, whether or not a provider is configured.
CREATE TABLE outbox (
  id         TEXT PRIMARY KEY,
  to_email   TEXT NOT NULL,
  subject    TEXT NOT NULL,
  body       TEXT NOT NULL,
  status     TEXT NOT NULL CHECK (status IN ('sent', 'logged', 'failed')),
  error      TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

-- What HMRC's digital-platform reporting needs for each pro: legal name, date of birth, address, and a tax reference.
CREATE TABLE pro_tax_details (
  user_id       TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  legal_name    TEXT NOT NULL,
  date_of_birth TEXT NOT NULL,
  address_line  TEXT NOT NULL,
  postcode      TEXT NOT NULL,
  ni_number     TEXT NOT NULL DEFAULT '',
  utr           TEXT NOT NULL DEFAULT '',
  vat_number    TEXT NOT NULL DEFAULT '',
  updated_at    TEXT NOT NULL
);

-- Right-to-work checks, kept as a history: the admin records what was seen, when, and until when it holds.
CREATE TABLE right_to_work_checks (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  method     TEXT NOT NULL CHECK (method IN ('passport_uk', 'share_code', 'other_document')),
  checked_on TEXT NOT NULL,
  expires_on TEXT,
  reference  TEXT NOT NULL DEFAULT '',
  notes      TEXT NOT NULL DEFAULT '',
  checked_by TEXT NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL
);
CREATE INDEX rtw_by_user ON right_to_work_checks(user_id, checked_on);
