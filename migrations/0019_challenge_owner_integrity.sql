-- Enforce challenge ownership at the database boundary.
-- A challenge-day row must belong to the same account as its parent challenge.
-- Existing data was checked for mismatches before adding this constraint.
ALTER TABLE user_challenges
  ADD CONSTRAINT user_challenges_id_user_key UNIQUE (id, user_id);

ALTER TABLE challenge_days
  DROP CONSTRAINT IF EXISTS challenge_days_challenge_id_fkey;

ALTER TABLE challenge_days
  ADD CONSTRAINT challenge_days_challenge_owner_fkey
  FOREIGN KEY (challenge_id, user_id)
  REFERENCES user_challenges (id, user_id)
  ON DELETE CASCADE;
