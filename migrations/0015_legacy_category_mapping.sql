-- Finish translating all labels from the previous category catalogue.
UPDATE user_challenges SET category = CASE category
  WHEN 'Career & Professional Growth' THEN 'Personal Development'
  WHEN 'Work & Job Performance' THEN 'Productivity & Time Management'
  WHEN 'Education & Study' THEN 'Reading & Learning'
  WHEN 'Projects & Portfolio' THEN 'Personal Development'
  WHEN 'Freelancing & Client Work' THEN 'Business & Entrepreneurship'
  WHEN 'Job Search & Interview Preparation' THEN 'Communication & English'
  WHEN 'Research & Innovation' THEN 'Science & Research'
  WHEN 'Health & Wellness' THEN 'Yoga & Mindfulness'
  WHEN 'Nutrition & Meal Planning' THEN 'Fitness & Exercise'
  WHEN 'Writing & Communication' THEN 'Communication & English'
  WHEN 'Community & Volunteering' THEN 'Personal Development'
  WHEN 'Home & Life Management' THEN 'Personal Development'
  WHEN 'Mindfulness & Wellbeing' THEN 'Yoga & Mindfulness'
  ELSE category END;

UPDATE tracker_users SET primary_category = CASE primary_category
  WHEN 'Career & Professional Growth' THEN 'Personal Development'
  WHEN 'Work & Job Performance' THEN 'Productivity & Time Management'
  WHEN 'Education & Study' THEN 'Reading & Learning'
  WHEN 'Projects & Portfolio' THEN 'Personal Development'
  WHEN 'Freelancing & Client Work' THEN 'Business & Entrepreneurship'
  WHEN 'Job Search & Interview Preparation' THEN 'Communication & English'
  WHEN 'Research & Innovation' THEN 'Science & Research'
  WHEN 'Health & Wellness' THEN 'Yoga & Mindfulness'
  WHEN 'Nutrition & Meal Planning' THEN 'Fitness & Exercise'
  WHEN 'Writing & Communication' THEN 'Communication & English'
  WHEN 'Community & Volunteering' THEN 'Personal Development'
  WHEN 'Home & Life Management' THEN 'Personal Development'
  WHEN 'Mindfulness & Wellbeing' THEN 'Yoga & Mindfulness'
  ELSE primary_category END;

UPDATE user_challenge_prefs SET category = CASE category
  WHEN 'Career & Professional Growth' THEN 'Personal Development'
  WHEN 'Work & Job Performance' THEN 'Productivity & Time Management'
  WHEN 'Education & Study' THEN 'Reading & Learning'
  WHEN 'Projects & Portfolio' THEN 'Personal Development'
  WHEN 'Freelancing & Client Work' THEN 'Business & Entrepreneurship'
  WHEN 'Job Search & Interview Preparation' THEN 'Communication & English'
  WHEN 'Research & Innovation' THEN 'Science & Research'
  WHEN 'Health & Wellness' THEN 'Yoga & Mindfulness'
  WHEN 'Nutrition & Meal Planning' THEN 'Fitness & Exercise'
  WHEN 'Writing & Communication' THEN 'Communication & English'
  WHEN 'Community & Volunteering' THEN 'Personal Development'
  WHEN 'Home & Life Management' THEN 'Personal Development'
  WHEN 'Mindfulness & Wellbeing' THEN 'Yoga & Mindfulness'
  ELSE category END;
