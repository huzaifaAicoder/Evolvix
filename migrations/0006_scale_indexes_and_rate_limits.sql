CREATE INDEX IF NOT EXISTS idx_dsa_days_user_day
  ON dsa_days (user_id, day_number);

CREATE INDEX IF NOT EXISTS idx_dsa_days_user_status_day
  ON dsa_days (user_id, status, day_number);

CREATE INDEX IF NOT EXISTS idx_tracker_sessions_user_expires
  ON tracker_sessions (user_id, expires_at);

CREATE INDEX IF NOT EXISTS idx_tracker_users_email_lower
  ON tracker_users (LOWER(email));

CREATE INDEX IF NOT EXISTS idx_tracker_users_role_created
  ON tracker_users (role, created_at ASC, id ASC);

CREATE INDEX IF NOT EXISTS idx_tracker_users_role_active
  ON tracker_users (role, last_active_at DESC);

CREATE TABLE IF NOT EXISTS rate_limits (
  bucket_key TEXT PRIMARY KEY,
  hits INTEGER NOT NULL DEFAULT 1,
  reset_at TIMESTAMP NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_rate_limits_reset_at
  ON rate_limits (reset_at);
