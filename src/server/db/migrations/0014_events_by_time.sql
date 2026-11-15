-- The audience reports filter page views by time alone; without this they read the whole table on every load.
CREATE INDEX IF NOT EXISTS events_by_at ON events(at);
