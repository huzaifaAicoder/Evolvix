CREATE TABLE IF NOT EXISTS user_challenge_prefs (
  user_id BIGINT PRIMARY KEY REFERENCES tracker_users(id) ON DELETE CASCADE,
  start_date DATE,
  custom_title TEXT NOT NULL DEFAULT '',
  target_days INTEGER NOT NULL DEFAULT 111 CHECK (target_days >= 1 AND target_days <= 365),
  updated_at TIMESTAMP NOT NULL DEFAULT now()
);
