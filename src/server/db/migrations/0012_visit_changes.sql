-- A household skipping or moving one visit, and saying nobody came (PRODUCT.md, Changing a visit, as built 13 November 2026).
-- The visit's status column is left as it is: a skip and a reported no-show both close the visit as cancelled, which is
-- what every query that asks "is this visit still on" already reads, and the columns below say how it was closed.

-- A skip: the household's cancellation in good time, told apart from the visits cancelled when an arrangement ends.
ALTER TABLE visits ADD COLUMN skipped_at TEXT;

-- A moved visit keeps the start it was planned on, so the rhythm is still planned from that date, and names the window
-- it moved to: the introduction's window is only the usual one.
ALTER TABLE visits ADD COLUMN moved_from TEXT;
ALTER TABLE visits ADD COLUMN moved_window TEXT CHECK (moved_window IN ('am', 'pm', 'eve'));

-- A household saying nobody came. 'released': the hold was let go and nothing charged; the visit is closed as cancelled
-- by its pro, which is what it costs the household. 'captured': it had been paid already, so the visit stays completed
-- and a refund is the admin's to make in Stripe. Unresolved reports are on the admin board until the admin clears them.
ALTER TABLE visits ADD COLUMN no_show_reported_at TEXT;
ALTER TABLE visits ADD COLUMN no_show_note TEXT NOT NULL DEFAULT '';
ALTER TABLE visits ADD COLUMN no_show_money TEXT CHECK (no_show_money IN ('released', 'captured'));
ALTER TABLE visits ADD COLUMN no_show_resolved_at TEXT;
CREATE INDEX visits_no_show ON visits(no_show_reported_at) WHERE no_show_reported_at IS NOT NULL;

-- A household asking its pro to move one visit to another window of the same week. The visit moves only when the pro
-- accepts; declined, withdrawn or lapsed (no answer in time), it stays where it was.
CREATE TABLE visit_moves (
  id             TEXT PRIMARY KEY,
  visit_id       TEXT NOT NULL REFERENCES visits(id) ON DELETE CASCADE,
  from_starts_at TEXT NOT NULL,
  to_starts_at   TEXT NOT NULL,
  to_ends_at     TEXT NOT NULL,
  to_window      TEXT NOT NULL CHECK (to_window IN ('am', 'pm', 'eve')),
  -- Optional, from the household. The same 200 characters the form and the action allow.
  note           TEXT NOT NULL DEFAULT '' CHECK (length(note) <= 200),
  status         TEXT NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'accepted', 'declined', 'withdrawn', 'lapsed')),
  created_at     TEXT NOT NULL,
  answered_at    TEXT
);
-- One open request per visit.
CREATE UNIQUE INDEX visit_moves_one_open ON visit_moves(visit_id) WHERE status = 'requested';
CREATE INDEX visit_moves_by_visit ON visit_moves(visit_id, created_at);
