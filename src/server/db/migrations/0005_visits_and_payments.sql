-- Card payments through Stripe Connect Express, and the per-visit records they need (PRODUCT.md, decisions of 23 October 2026).
-- The household's card is saved and authenticated at its first booking. Each visit is held on that card up to seven days
-- ahead, confirmed only if the hold succeeds, and captured after it happens: the pro's share to their connected account,
-- Fixture's fee kept as the application fee. Visits are planned from accepted introductions by src/lib/visits.ts.

-- The household's saved card. One Stripe customer per household; the card is replaced, never added to.
ALTER TABLE household_profiles ADD COLUMN stripe_customer_id TEXT;
ALTER TABLE household_profiles ADD COLUMN card_payment_method_id TEXT;
ALTER TABLE household_profiles ADD COLUMN card_brand TEXT;
ALTER TABLE household_profiles ADD COLUMN card_last4 TEXT;
ALTER TABLE household_profiles ADD COLUMN card_saved_at TEXT;

-- The pro's Express account. 'onboarding' until Stripe can pay them, 'restricted' when Stripe needs more from them.
ALTER TABLE cleaner_profiles ADD COLUMN stripe_account_id TEXT;
ALTER TABLE cleaner_profiles ADD COLUMN payouts_status TEXT NOT NULL DEFAULT 'none' CHECK (payouts_status IN ('none', 'onboarding', 'enabled', 'restricted'));

CREATE TABLE visits (
  id                 TEXT PRIMARY KEY,
  introduction_id    TEXT NOT NULL REFERENCES introductions(id) ON DELETE CASCADE,
  -- Who does this visit: the introduction's pro, or the pro who took it as cover.
  cleaner_id         TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  -- Set on a cover visit: the visit its own pro cancelled.
  cover_for          TEXT REFERENCES visits(id) ON DELETE SET NULL,
  -- The start and end of the window in UTC; the exact time inside it is agreed between the two sides.
  starts_at          TEXT NOT NULL,
  ends_at            TEXT NOT NULL,
  hours              REAL NOT NULL,
  -- Locked from the introduction: the pro's share, Fixture's fee, and their sum, which is the hold.
  pro_share_pence    INTEGER NOT NULL,
  fee_pence          INTEGER NOT NULL,
  price_pence        INTEGER NOT NULL,
  -- scheduled: no hold yet. confirmed: held. unconfirmed: the hold could not be placed, see problem.
  -- completed: captured after the visit. cancelled: see cancelled_by, cancelled_late and captured_pence.
  status             TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'confirmed', 'unconfirmed', 'completed', 'cancelled')),
  problem            TEXT CHECK (problem IN ('no_card', 'pro_payouts', 'declined', 'authentication', 'expired')),
  problem_detail     TEXT NOT NULL DEFAULT '',
  payment_intent_id  TEXT,
  hold_expires_at    TEXT,
  hold_attempts      INTEGER NOT NULL DEFAULT 0,
  hold_attempted_at  TEXT,
  held_at            TEXT,
  captured_pence     INTEGER NOT NULL DEFAULT 0,
  -- Of captured_pence, what Fixture kept as the application fee. Zero on a late cancellation.
  fee_captured_pence INTEGER NOT NULL DEFAULT 0,
  captured_at        TEXT,
  cancelled_by       TEXT CHECK (cancelled_by IN ('household', 'pro', 'fixture')),
  cancelled_late     INTEGER NOT NULL DEFAULT 0,
  cancelled_at       TEXT,
  created_at         TEXT NOT NULL,
  updated_at         TEXT NOT NULL
);
-- One planned visit per date per introduction; covers sit beside the visit they replace.
CREATE UNIQUE INDEX visits_one_per_start ON visits(introduction_id, starts_at) WHERE cover_for IS NULL;
CREATE INDEX visits_by_status ON visits(status, starts_at);
CREATE INDEX visits_by_cleaner ON visits(cleaner_id, starts_at);
CREATE INDEX visits_by_intent ON visits(payment_intent_id);
CREATE INDEX visits_covering ON visits(cover_for);

-- Stripe delivers webhooks at least once; each event is handled once.
CREATE TABLE stripe_events (
  id          TEXT PRIMARY KEY,
  type        TEXT NOT NULL,
  received_at TEXT NOT NULL
);
