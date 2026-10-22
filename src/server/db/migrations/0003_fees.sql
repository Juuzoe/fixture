-- Fixture's fee is worked out per booking (src/lib/pricing.ts) and locked on the introduction when it is asked for,
-- so the household pays what it saw even if the district gets busier afterwards. Earlier rows were £4.00 an hour flat.
ALTER TABLE introductions ADD COLUMN fee_pence INTEGER NOT NULL DEFAULT 400;
ALTER TABLE introductions ADD COLUMN fee_visit_pence INTEGER NOT NULL DEFAULT 0;
UPDATE introductions SET fee_visit_pence = CAST(ROUND(fee_pence * hours) AS INTEGER);
