-- Pros' tax details and right-to-work evidence, needed before the first paid booking.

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
