-- Multi-service. A pro offers one or more services, each at its own rate; an introduction is for one service
-- and may be a single visit or a monthly one as well as weekly or fortnightly.

-- Every existing pro was a cleaner at one rate.
ALTER TABLE cleaner_profiles ADD COLUMN services TEXT NOT NULL DEFAULT '[]';
UPDATE cleaner_profiles SET services = json_array(json_object('id', 'cleaning', 'rate_pence', rate_pence));

-- SQLite cannot widen a CHECK in place, so the introductions table is rebuilt. Nothing references it.
CREATE TABLE introductions_new (
  id             TEXT PRIMARY KEY,
  household_id   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  cleaner_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  service        TEXT NOT NULL DEFAULT 'cleaning',
  day            INTEGER NOT NULL CHECK (day BETWEEN 1 AND 7),
  window         TEXT NOT NULL CHECK (window IN ('am', 'pm', 'eve')),
  hours          REAL NOT NULL,
  frequency      TEXT NOT NULL CHECK (frequency IN ('once', 'weekly', 'fortnightly', 'monthly')),
  rate_pence     INTEGER NOT NULL,
  household_note TEXT NOT NULL DEFAULT '',
  cleaner_note   TEXT NOT NULL DEFAULT '',
  status         TEXT NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'accepted', 'declined', 'withdrawn', 'ended')),
  created_by     TEXT NOT NULL CHECK (created_by IN ('household', 'admin')),
  created_at     TEXT NOT NULL,
  updated_at     TEXT NOT NULL,
  decided_at     TEXT
);
INSERT INTO introductions_new (id, household_id, cleaner_id, service, day, window, hours, frequency, rate_pence, household_note, cleaner_note, status, created_by, created_at, updated_at, decided_at)
  SELECT id, household_id, cleaner_id, 'cleaning', day, window, hours, frequency, rate_pence, household_note, cleaner_note, status, created_by, created_at, updated_at, decided_at FROM introductions;
DROP TABLE introductions;
ALTER TABLE introductions_new RENAME TO introductions;

CREATE INDEX intro_by_household ON introductions(household_id, created_at);
CREATE INDEX intro_by_cleaner ON introductions(cleaner_id, status);
CREATE INDEX intro_by_status ON introductions(status, created_at);
-- One open request per pair per service: a household can have the same pro clean weekly and do the garden.
CREATE UNIQUE INDEX intro_one_open ON introductions(household_id, cleaner_id, service) WHERE status IN ('requested', 'accepted');
