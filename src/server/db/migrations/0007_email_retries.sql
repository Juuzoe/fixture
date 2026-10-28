-- Each try at the provider is counted, so the job stops retrying an email after a few failures.
ALTER TABLE email_outbox ADD COLUMN attempts INTEGER NOT NULL DEFAULT 0;
UPDATE email_outbox SET attempts = 1 WHERE status <> 'pending';
