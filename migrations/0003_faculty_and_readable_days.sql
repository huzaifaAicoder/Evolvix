ALTER TABLE tracker_users ADD COLUMN IF NOT EXISTS roll_no TEXT;
ALTER TABLE tracker_users ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'student';
ALTER TABLE tracker_users ADD COLUMN IF NOT EXISTS last_active_at TIMESTAMP;

ALTER TABLE tracker_users DROP CONSTRAINT IF EXISTS tracker_users_role_check;
ALTER TABLE tracker_users
  ADD CONSTRAINT tracker_users_role_check CHECK (role IN ('student', 'faculty'));

CREATE UNIQUE INDEX IF NOT EXISTS idx_tracker_users_roll_no_unique
  ON tracker_users (UPPER(roll_no))
  WHERE roll_no IS NOT NULL AND btrim(roll_no) <> '';

UPDATE tracker_users
SET role = 'faculty'
WHERE username = 'huzaifa';

UPDATE tracker_users u
SET last_active_at = COALESCE(
  (SELECT MAX(d.updated_at) FROM dsa_days d WHERE d.user_id = u.id),
  u.created_at
)
WHERE last_active_at IS NULL;

ALTER TABLE dsa_days ADD COLUMN IF NOT EXISTS username TEXT NOT NULL DEFAULT '';
ALTER TABLE dsa_days ADD COLUMN IF NOT EXISTS display_name TEXT NOT NULL DEFAULT '';

UPDATE dsa_days d
SET
  username = u.username,
  display_name = u.name
FROM tracker_users u
WHERE d.user_id = u.id;

CREATE INDEX IF NOT EXISTS idx_dsa_days_username ON dsa_days (username);
