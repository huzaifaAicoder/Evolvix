-- Additive foundation for multiple independent challenges per account.
-- Existing DSA tracker tables remain untouched; legacy data is copied, not moved.
CREATE TABLE IF NOT EXISTS user_challenges (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES tracker_users(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  subcategory TEXT NOT NULL DEFAULT '',
  challenge_name TEXT NOT NULL,
  target_days INTEGER NOT NULL CHECK (target_days >= 1 AND target_days <= 365),
  start_date DATE NOT NULL DEFAULT CURRENT_DATE,
  visibility TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'private')),
  motivation TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'paused', 'archived')),
  is_legacy BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT now(),
  updated_at TIMESTAMP NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_user_challenges_user_status
  ON user_challenges (user_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_challenges_cohort
  ON user_challenges (category, target_days, visibility, status);

CREATE TABLE IF NOT EXISTS challenge_days (
  id BIGSERIAL PRIMARY KEY,
  challenge_id BIGINT NOT NULL REFERENCES user_challenges(id) ON DELETE CASCADE,
  user_id BIGINT NOT NULL REFERENCES tracker_users(id) ON DELETE CASCADE,
  day_number INTEGER NOT NULL CHECK (day_number >= 1 AND day_number <= 365),
  problem_name TEXT NOT NULL DEFAULT '',
  topic_tag TEXT NOT NULL DEFAULT '',
  subtopic TEXT NOT NULL DEFAULT '',
  learning_type TEXT NOT NULL DEFAULT '',
  tags JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Solved', 'Revised', 'Pending')),
  notes TEXT NOT NULL DEFAULT '',
  solved_date DATE,
  created_at TIMESTAMP NOT NULL DEFAULT now(),
  updated_at TIMESTAMP NOT NULL DEFAULT now(),
  UNIQUE (challenge_id, day_number)
);

CREATE INDEX IF NOT EXISTS idx_challenge_days_challenge_status
  ON challenge_days (challenge_id, status, day_number);
CREATE INDEX IF NOT EXISTS idx_challenge_days_user_challenge
  ON challenge_days (user_id, challenge_id);

-- Backfill one legacy challenge for each existing student. New users will
-- receive challenges only through onboarding; no fake default category is assigned.
INSERT INTO user_challenges
  (user_id, category, subcategory, challenge_name, target_days, start_date, visibility, motivation, status, is_legacy)
SELECT
  u.id,
  COALESCE(NULLIF(btrim(u.primary_category), ''), 'Programming & Software Development'),
  '',
  COALESCE(NULLIF(btrim(p.custom_title), ''), '111-Day DSA in C Tracker'),
  COALESCE(p.target_days, 111),
  COALESCE(p.start_date, cs.start_date, CURRENT_DATE),
  'public',
  '',
  'active',
  TRUE
FROM tracker_users u
LEFT JOIN user_challenge_prefs p ON p.user_id = u.id
LEFT JOIN challenge_settings cs ON cs.id = 1
WHERE u.role = 'student'
  AND NOT EXISTS (
    SELECT 1 FROM user_challenges c
    WHERE c.user_id = u.id AND c.is_legacy = TRUE
  );

-- Copy legacy daily records into the new challenge-scoped table. Original
-- dsa_days rows remain the source of truth until the new APIs are verified.
INSERT INTO challenge_days
  (challenge_id, user_id, day_number, problem_name, topic_tag, subtopic, learning_type, tags, status, notes, solved_date, created_at, updated_at)
SELECT
  c.id, d.user_id, d.day_number, d.problem_name, d.topic_tag,
  COALESCE(d.subtopic, ''), COALESCE(d.learning_type, ''),
  COALESCE(d.tags, '[]'::jsonb), d.status, d.notes, d.solved_date,
  d.created_at, d.updated_at
FROM user_challenges c
JOIN dsa_days d ON d.user_id = c.user_id
WHERE c.is_legacy = TRUE
  AND NOT EXISTS (
    SELECT 1 FROM challenge_days cd
    WHERE cd.challenge_id = c.id AND cd.day_number = d.day_number
  );
