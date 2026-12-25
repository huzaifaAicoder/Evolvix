ALTER TABLE user_challenges
  ADD COLUMN IF NOT EXISTS current_attempt INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS current_streak INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS longest_streak INTEGER NOT NULL DEFAULT 0;

ALTER TABLE challenge_days
  ADD COLUMN IF NOT EXISTS attempt_number INTEGER NOT NULL DEFAULT 1;

ALTER TABLE challenge_days
  DROP CONSTRAINT IF EXISTS challenge_days_challenge_id_day_number_key;

ALTER TABLE challenge_days
  ADD CONSTRAINT challenge_days_challenge_attempt_day_key
  UNIQUE (challenge_id, attempt_number, day_number);

CREATE INDEX IF NOT EXISTS idx_challenge_days_attempt
  ON challenge_days (challenge_id, attempt_number, day_number);

CREATE TABLE IF NOT EXISTS challenge_attempts (
  id BIGSERIAL PRIMARY KEY,
  challenge_id BIGINT NOT NULL REFERENCES user_challenges(id) ON DELETE CASCADE,
  attempt_number INTEGER NOT NULL CHECK (attempt_number >= 1),
  started_at DATE NOT NULL DEFAULT CURRENT_DATE,
  ended_at DATE,
  completed_days INTEGER NOT NULL DEFAULT 0,
  longest_streak INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'restarted', 'completed')),
  created_at TIMESTAMP NOT NULL DEFAULT now(),
  UNIQUE (challenge_id, attempt_number)
);

INSERT INTO challenge_attempts (challenge_id, attempt_number, started_at)
SELECT id, 1, start_date
FROM user_challenges
WHERE NOT EXISTS (
  SELECT 1 FROM challenge_attempts a WHERE a.challenge_id = user_challenges.id AND a.attempt_number = 1
);

CREATE TABLE IF NOT EXISTS challenge_badges (
  id BIGSERIAL PRIMARY KEY,
  challenge_id BIGINT NOT NULL REFERENCES user_challenges(id) ON DELETE CASCADE,
  milestone_days INTEGER NOT NULL,
  badge_name TEXT NOT NULL,
  earned_at TIMESTAMP NOT NULL DEFAULT now(),
  UNIQUE (challenge_id, milestone_days)
);
