-- Add verified mailbox ownership state without changing or deleting existing accounts.
ALTER TABLE tracker_users
  ADD COLUMN IF NOT EXISTS email_verified_at TIMESTAMP WITHOUT TIME ZONE;

CREATE INDEX IF NOT EXISTS idx_tracker_users_verified_email
  ON tracker_users (LOWER(email))
  WHERE email_verified_at IS NOT NULL;
