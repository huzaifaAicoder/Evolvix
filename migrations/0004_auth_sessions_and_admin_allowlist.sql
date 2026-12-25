ALTER TABLE tracker_users ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE tracker_users ADD COLUMN IF NOT EXISTS password_hash TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_tracker_users_email_unique
  ON tracker_users (LOWER(email))
  WHERE email IS NOT NULL AND btrim(email) <> '';

CREATE TABLE IF NOT EXISTS tracker_sessions (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES tracker_users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_tracker_sessions_user_id ON tracker_sessions (user_id);
CREATE INDEX IF NOT EXISTS idx_tracker_sessions_expires_at ON tracker_sessions (expires_at);

CREATE TABLE IF NOT EXISTS admin_emails (
  email TEXT PRIMARY KEY,
  added_by TEXT NOT NULL DEFAULT 'system',
  created_at TIMESTAMP NOT NULL DEFAULT now()
);
