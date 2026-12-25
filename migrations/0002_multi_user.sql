CREATE TABLE IF NOT EXISTS tracker_users (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  username TEXT NOT NULL UNIQUE,
  pin_hash TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT now()
);

INSERT INTO tracker_users (name, username)
SELECT 'Huzaifa', 'huzaifa'
WHERE NOT EXISTS (SELECT 1 FROM tracker_users WHERE username = 'huzaifa');

ALTER TABLE dsa_days ADD COLUMN IF NOT EXISTS user_id BIGINT;

UPDATE dsa_days
SET user_id = (SELECT id FROM tracker_users WHERE username = 'huzaifa')
WHERE user_id IS NULL;

ALTER TABLE dsa_days ALTER COLUMN user_id SET NOT NULL;

ALTER TABLE dsa_days DROP CONSTRAINT IF EXISTS dsa_days_pkey;
ALTER TABLE dsa_days ADD PRIMARY KEY (user_id, day_number);

ALTER TABLE dsa_days
  ADD CONSTRAINT fk_dsa_days_user
  FOREIGN KEY (user_id) REFERENCES tracker_users(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_dsa_days_user_id ON dsa_days(user_id);
