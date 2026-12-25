import { db } from 'hatchable';
import { requireSession } from '../lib/auth.js';
import { CHALLENGE_DURATIONS, LEADERBOARD_CATEGORIES } from '../lib/categories.js';
import { clearCachePrefix } from '../lib/cache.js';
import { enforceRateLimit } from '../lib/rate-limit.js';

export const access = 'user';
export const methods = ['GET', 'POST'];

const PERSONAL_ONLY = new Set(['Customize Your Category', 'Personal Goals & Habits']);
const VALID_MOTIVATIONS = new Set([
  '', 'Build a consistent habit', 'Learn a new skill', 'Improve performance',
  'Compete with others', 'Achieve a personal goal', 'Challenge myself'
]);

function todayInTimezone(timezone) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

function cleanDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const parsed = new Date(value + 'T00:00:00.000Z');
  return Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value ? null : value;
}

export default async function (req, res) {
  try {
    const auth = await requireSession(db, req);
    if (!auth.ok) return res.status(auth.status).json({ error: auth.error });
    const user = auth.user;
    const userId = Number(user.id);

    if (req.method === 'POST') {
      const allowed = await enforceRateLimit(db, req, res, {
        scope: 'onboarding-create', max: 5, windowSeconds: 300,
        identity: `user:${userId}`, globalMax: 100,
      });
      if (!allowed) return;
    }

    if (req.method === 'GET') {
      const result = await db.query(
        'SELECT onboarding_completed, category, subcategory, visibility, motivation FROM user_challenge_prefs WHERE user_id = $1 LIMIT 1',
        [userId]
      );
      const row = result.rows && result.rows[0];
      const completed = Boolean(row && row.onboarding_completed);
      return res.json({
        completed,
        onboarding: completed ? {
          category: row.category || user.primary_category || '',
          subcategory: row.subcategory || '',
          visibility: row.visibility || 'public',
          motivation: row.motivation || ''
        } : null
      });
    }

    if (user.role !== 'student') {
      return res.status(403).json({ error: 'Only student accounts can create a personal challenge.' });
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    let category = typeof body.category === 'string' ? body.category.trim() : '';
    const customCategory = typeof body.custom_category === 'string' ? body.custom_category.trim().slice(0, 60) : '';
    const subcategory = typeof body.subcategory === 'string' ? body.subcategory.trim().slice(0, 80) : '';
    const challengeName = typeof body.challenge_name === 'string' ? body.challenge_name.trim().slice(0, 100) : '';
    const targetDays = Number(body.target_days);
    const visibility = body.visibility === 'private' ? 'private' : body.visibility === 'public' ? 'public' : '';
    const motivation = typeof body.motivation === 'string' ? body.motivation.trim() : '';
    const rawTimezone = typeof body.timezone === 'string' ? body.timezone.trim() : 'UTC';
    let timezone = 'UTC';
    try { new Intl.DateTimeFormat('en-US', { timeZone: rawTimezone }); timezone = rawTimezone; } catch (_) {}

    if (category === 'Customize Your Category') {
      if (customCategory.length < 2) return res.status(400).json({ error: 'Please enter a category name (at least 2 characters).' });
      category = customCategory;
    } else if (!LEADERBOARD_CATEGORIES.includes(category)) {
      return res.status(400).json({ error: 'Please choose a valid main category.' });
    }
    if (category.length > 60) return res.status(400).json({ error: 'Category name is too long.' });
    if (!challengeName || challengeName.length < 2) return res.status(400).json({ error: 'Please enter or choose a challenge name.' });
    if (!Number.isInteger(targetDays) || !CHALLENGE_DURATIONS.includes(targetDays)) {
      return res.status(400).json({ error: 'Please choose one of the available challenge durations.' });
    }
    if (!visibility) return res.status(400).json({ error: 'Please choose Public or Private visibility.' });
    if (!VALID_MOTIVATIONS.has(motivation)) return res.status(400).json({ error: 'Please choose a valid motivation option.' });

    const isCustomCategory = !LEADERBOARD_CATEGORIES.includes(category);
    if ((isCustomCategory || PERSONAL_ONLY.has(category)) && visibility !== 'private') {
      return res.status(400).json({ error: 'Custom categories are currently private. You can still explore public leaderboards separately.' });
    }

    const existing = await db.query(
      'SELECT onboarding_completed FROM user_challenge_prefs WHERE user_id = $1 LIMIT 1',
      [userId]
    );
    if (existing.rows && existing.rows[0] && existing.rows[0].onboarding_completed) {
      return res.status(409).json({ error: 'Your first challenge is already set up.' });
    }

    const today = todayInTimezone(timezone);
    const requestedDate = body.start_date ? cleanDate(body.start_date) : today;
    if (!requestedDate) return res.status(400).json({ error: 'Choose a valid start date.' });
    if (requestedDate > today) return res.status(400).json({ error: 'A challenge cannot start in the future.' });
    if (visibility === 'public' && requestedDate !== today) {
      return res.status(400).json({ error: 'Public challenges start today to keep leaderboard comparisons fair. Custom dates are available for private challenges.' });
    }
    const startDate = visibility === 'private' ? requestedDate : today;
    const challenge = await db.query(
      `WITH inserted_challenge AS (
         INSERT INTO user_challenges
           (user_id, category, subcategory, challenge_name, target_days, start_date, visibility, motivation, timezone, status)
         VALUES ($1, $2, $3, $4, $5, $6::date, $7, $8, $9, 'active')
         RETURNING id, start_date
       ),
       inserted_attempt AS (
         INSERT INTO challenge_attempts (challenge_id, attempt_number, started_at)
         SELECT id, 1, start_date FROM inserted_challenge
         ON CONFLICT (challenge_id, attempt_number) DO NOTHING
         RETURNING challenge_id
       ),
       saved_preferences AS (
         INSERT INTO user_challenge_prefs
           (user_id, start_date, custom_title, target_days, category, subcategory, visibility, motivation, onboarding_completed, updated_at)
         SELECT $1, start_date, $4, $5, $2, $3, $7, $8, TRUE, now()
         FROM inserted_challenge
         ON CONFLICT (user_id) DO UPDATE SET
           start_date = EXCLUDED.start_date,
           custom_title = EXCLUDED.custom_title,
           target_days = EXCLUDED.target_days,
           category = EXCLUDED.category,
           subcategory = EXCLUDED.subcategory,
           visibility = EXCLUDED.visibility,
           motivation = EXCLUDED.motivation,
           onboarding_completed = TRUE,
           updated_at = now()
         RETURNING user_id
       ),
       updated_user AS (
         UPDATE tracker_users SET primary_category = $2, last_active_at = now()
         WHERE id = $1 RETURNING id
       )
       SELECT id, start_date FROM inserted_challenge`,
      [userId, category, subcategory, challengeName, targetDays, startDate, visibility, motivation, timezone]
    );
    clearCachePrefix('lb:');
    clearCachePrefix('faculty:');

    return res.status(201).json({
      success: true,
      challenge: {
        id: Number(challenge.rows[0].id),
        category, subcategory, challenge_name: challengeName,
        target_days: targetDays, visibility, start_date: String(challenge.rows[0].start_date).slice(0, 10)
      }
    });
  } catch (err) {
    console.error('API /api/onboarding failed:', err.message);
    return res.status(500).json({ error: 'Unable to load or save onboarding.' });
  }
}
