ALTER TABLE admin_emails
  ADD COLUMN IF NOT EXISTS access_level TEXT NOT NULL DEFAULT 'faculty';

ALTER TABLE admin_emails
  DROP CONSTRAINT IF EXISTS admin_emails_access_level_check;

ALTER TABLE admin_emails
  ADD CONSTRAINT admin_emails_access_level_check
  CHECK (access_level IN ('faculty', 'super_admin'));

-- Preserve the existing owner/admin account and grant the root permission only to it.
UPDATE admin_emails
SET access_level = 'super_admin'
WHERE LOWER(email) = LOWER(current_setting('evolvix.owner_email', true));

CREATE INDEX IF NOT EXISTS idx_admin_emails_access_level
  ON admin_emails (access_level, LOWER(email));
