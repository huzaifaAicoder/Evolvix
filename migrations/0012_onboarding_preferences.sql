ALTER TABLE tracker_users ALTER COLUMN primary_category DROP DEFAULT;
ALTER TABLE tracker_users ADD COLUMN IF NOT EXISTS organization TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS tracker_users_email_lower_unique ON tracker_users (LOWER(email)) WHERE email IS NOT NULL;

ALTER TABLE user_challenge_prefs
  ADD COLUMN IF NOT EXISTS category TEXT,
  ADD COLUMN IF NOT EXISTS subcategory TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS visibility TEXT NOT NULL DEFAULT 'public'
    CHECK (visibility IN ('public', 'private')),
  ADD COLUMN IF NOT EXISTS motivation TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE;

UPDATE user_challenge_prefs p
SET category = COALESCE(NULLIF(btrim(u.primary_category), ''), 'Programming & Software Development'),
    onboarding_completed = TRUE
FROM tracker_users u
WHERE p.user_id = u.id AND p.onboarding_completed = FALSE;

INSERT INTO user_challenge_prefs (user_id, category, onboarding_completed)
SELECT u.id, COALESCE(NULLIF(btrim(u.primary_category), ''), 'Programming & Software Development'), TRUE
FROM tracker_users u
WHERE u.role = 'student'
  AND EXISTS (SELECT 1 FROM user_challenges c WHERE c.user_id = u.id AND c.is_legacy = TRUE)
  AND NOT EXISTS (SELECT 1 FROM user_challenge_prefs p WHERE p.user_id = u.id);

-- Normalize the previous version's category labels into the new universal taxonomy.
UPDATE user_challenges SET category = CASE category
  WHEN 'Programming & Software Development' THEN 'Programming & DSA'
  WHEN 'AI, Data & Automation' THEN 'AI & Machine Learning'
  WHEN 'Cybersecurity & IT' THEN 'Cybersecurity'
  WHEN 'Fitness & Strength Training' THEN 'Fitness & Exercise'
  WHEN 'Productivity & Habit Building' THEN 'Productivity & Time Management'
  WHEN 'Reading & Knowledge' THEN 'Reading & Learning'
  WHEN 'Finance & Budgeting' THEN 'Personal Finance'
  WHEN 'Design & Creative Arts' THEN 'Art & Drawing'
  WHEN 'Content Creation & Media' THEN 'Video Editing & Content Creation'
  WHEN 'Music & Performing Arts' THEN 'Music & Instruments'
  WHEN 'Personal / Custom Goals (Private)' THEN 'Personal Goals & Habits'
  ELSE category END;

UPDATE user_challenges
SET visibility = 'private'
WHERE category = 'Personal Goals & Habits';

UPDATE tracker_users SET primary_category = CASE primary_category
  WHEN 'Programming & Software Development' THEN 'Programming & DSA'
  WHEN 'AI, Data & Automation' THEN 'AI & Machine Learning'
  WHEN 'Cybersecurity & IT' THEN 'Cybersecurity'
  WHEN 'Fitness & Strength Training' THEN 'Fitness & Exercise'
  WHEN 'Productivity & Habit Building' THEN 'Productivity & Time Management'
  WHEN 'Reading & Knowledge' THEN 'Reading & Learning'
  WHEN 'Finance & Budgeting' THEN 'Personal Finance'
  WHEN 'Design & Creative Arts' THEN 'Art & Drawing'
  WHEN 'Content Creation & Media' THEN 'Video Editing & Content Creation'
  WHEN 'Music & Performing Arts' THEN 'Music & Instruments'
  WHEN 'Personal / Custom Goals (Private)' THEN 'Personal Goals & Habits'
  ELSE primary_category END;

UPDATE user_challenge_prefs SET category = CASE category
  WHEN 'Programming & Software Development' THEN 'Programming & DSA'
  WHEN 'AI, Data & Automation' THEN 'AI & Machine Learning'
  WHEN 'Cybersecurity & IT' THEN 'Cybersecurity'
  WHEN 'Fitness & Strength Training' THEN 'Fitness & Exercise'
  WHEN 'Productivity & Habit Building' THEN 'Productivity & Time Management'
  WHEN 'Reading & Knowledge' THEN 'Reading & Learning'
  WHEN 'Finance & Budgeting' THEN 'Personal Finance'
  WHEN 'Design & Creative Arts' THEN 'Art & Drawing'
  WHEN 'Content Creation & Media' THEN 'Video Editing & Content Creation'
  WHEN 'Music & Performing Arts' THEN 'Music & Instruments'
  WHEN 'Personal / Custom Goals (Private)' THEN 'Personal Goals & Habits'
  ELSE category END;
UPDATE user_challenge_prefs SET visibility = 'private'
WHERE category = 'Personal Goals & Habits';
