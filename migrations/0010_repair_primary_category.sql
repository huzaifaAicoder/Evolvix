-- Repair guard: ensure category metadata exists even if an earlier migration
-- was recorded/applied inconsistently. This is additive and safe for existing users.
ALTER TABLE tracker_users
  ADD COLUMN IF NOT EXISTS primary_category TEXT;

ALTER TABLE tracker_users
  ALTER COLUMN primary_category SET DEFAULT 'Programming & Software Development';

UPDATE tracker_users
SET primary_category = 'Programming & Software Development'
WHERE role = 'student'
  AND (primary_category IS NULL OR btrim(primary_category) = '');

CREATE INDEX IF NOT EXISTS idx_tracker_users_category_role
  ON tracker_users (primary_category, role);
