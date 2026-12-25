export const LEADERBOARD_CATEGORIES = [
  'Programming & DSA',
  'Web Development',
  'AI & Machine Learning',
  'Cybersecurity',
  'Mathematics',
  'Reading & Learning',
  'Writing & Journaling',
  'Communication & English',
  'Language Learning',
  'Art & Drawing',
  'Music & Instruments',
  'Video Editing & Content Creation',
  'Fitness & Exercise',
  'Yoga & Mindfulness',
  'Productivity & Time Management',
  'Business & Entrepreneurship',
  'Personal Finance',
  'Critical Thinking & Problem Solving',
  'Science & Research',
  'Personal Development',
  'Personal Goals & Habits',
];

export const PRIVATE_CATEGORY = 'Personal Goals & Habits';
export const CHALLENGE_DURATIONS = [
  3, 7, 14, 21, 30, 45, 60, 75, 90, 100,
  111, 120, 150, 180, 200, 240, 270, 300, 330, 365,
];

export function isLeaderboardCategory(value) {
  return LEADERBOARD_CATEGORIES.includes(value) && value !== PRIVATE_CATEGORY;
}

export function isValidCategory(value) {
  return LEADERBOARD_CATEGORIES.includes(value);
}
