-- Verified reviews of a pro (PRODUCT.md, Reviews, as built 13 November 2026).
-- One review per introduction, written by that introduction's household, and only once one of its visits was paid for:
-- the captured hold is what makes the review verifiable. The household and the pro are read through the introduction,
-- never copied here, so a review cannot name anyone the introduction does not.
CREATE TABLE reviews (
  id              TEXT PRIMARY KEY,
  introduction_id TEXT NOT NULL UNIQUE REFERENCES introductions(id) ON DELETE CASCADE,
  rating          INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  -- Optional. The same 600 characters the form and the action allow.
  body            TEXT NOT NULL DEFAULT '' CHECK (length(body) <= 600),
  -- Set by the admin, with the reason kept for the record. A hidden review is in no average, count or list.
  hidden          INTEGER NOT NULL DEFAULT 0 CHECK (hidden IN (0, 1)),
  hidden_reason   TEXT NOT NULL DEFAULT '',
  hidden_at       TEXT,
  created_at      TEXT NOT NULL,
  updated_at      TEXT NOT NULL
);
CREATE INDEX reviews_visible ON reviews(hidden, created_at);
