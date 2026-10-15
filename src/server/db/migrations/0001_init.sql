CREATE TABLE users (
  id            TEXT PRIMARY KEY,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL CHECK (role IN ('household', 'cleaner', 'admin')),
  name          TEXT NOT NULL,
  phone         TEXT NOT NULL DEFAULT '',
  created_at    TEXT NOT NULL,
  updated_at    TEXT NOT NULL
);

CREATE TABLE sessions (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX sessions_by_user ON sessions(user_id);
CREATE INDEX sessions_by_expiry ON sessions(expires_at);

CREATE TABLE household_profiles (
  user_id      TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  postcode     TEXT NOT NULL,
  district     TEXT NOT NULL,
  address_line TEXT NOT NULL DEFAULT '',
  bedrooms     INTEGER NOT NULL DEFAULT 2,
  bathrooms    INTEGER NOT NULL DEFAULT 1,
  hours        REAL NOT NULL DEFAULT 2.5,
  frequency    TEXT NOT NULL DEFAULT 'weekly' CHECK (frequency IN ('weekly', 'fortnightly')),
  slots        TEXT NOT NULL DEFAULT '[]',
  notes        TEXT NOT NULL DEFAULT '',
  updated_at   TEXT NOT NULL
);
CREATE INDEX household_by_district ON household_profiles(district);

CREATE TABLE cleaner_profiles (
  user_id              TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  headline             TEXT NOT NULL DEFAULT '',
  bio                  TEXT NOT NULL DEFAULT '',
  years_experience     INTEGER NOT NULL DEFAULT 0,
  rate_pence           INTEGER NOT NULL DEFAULT 1450,
  home_district        TEXT NOT NULL DEFAULT '',
  districts            TEXT NOT NULL DEFAULT '[]',
  availability         TEXT NOT NULL DEFAULT '[]',
  dbs_status           TEXT NOT NULL DEFAULT 'none' CHECK (dbs_status IN ('none', 'applied', 'held')),
  dbs_issued_on        TEXT,
  insurance_status     TEXT NOT NULL DEFAULT 'none' CHECK (insurance_status IN ('none', 'held')),
  insurance_expires_on TEXT,
  status               TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'paused', 'rejected')),
  status_reason        TEXT NOT NULL DEFAULT '',
  status_changed_at    TEXT,
  updated_at           TEXT NOT NULL
);
CREATE INDEX cleaner_by_status ON cleaner_profiles(status);

CREATE TABLE introductions (
  id             TEXT PRIMARY KEY,
  household_id   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  cleaner_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day            INTEGER NOT NULL CHECK (day BETWEEN 1 AND 7),
  window         TEXT NOT NULL CHECK (window IN ('am', 'pm', 'eve')),
  hours          REAL NOT NULL,
  frequency      TEXT NOT NULL CHECK (frequency IN ('weekly', 'fortnightly')),
  rate_pence     INTEGER NOT NULL,
  household_note TEXT NOT NULL DEFAULT '',
  cleaner_note   TEXT NOT NULL DEFAULT '',
  status         TEXT NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'accepted', 'declined', 'withdrawn', 'ended')),
  created_by     TEXT NOT NULL CHECK (created_by IN ('household', 'admin')),
  created_at     TEXT NOT NULL,
  updated_at     TEXT NOT NULL,
  decided_at     TEXT
);
CREATE INDEX intro_by_household ON introductions(household_id, created_at);
CREATE INDEX intro_by_cleaner ON introductions(cleaner_id, status);
CREATE INDEX intro_by_status ON introductions(status, created_at);
CREATE UNIQUE INDEX intro_one_open ON introductions(household_id, cleaner_id) WHERE status IN ('requested', 'accepted');

CREATE TABLE waitlist (
  id         TEXT PRIMARY KEY,
  email      TEXT NOT NULL,
  postcode   TEXT NOT NULL,
  district   TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX waitlist_by_district ON waitlist(district);
