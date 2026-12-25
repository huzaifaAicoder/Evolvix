import { db } from 'hatchable';
import { requireSession } from '../lib/auth.js';
import { CHALLENGE_DURATIONS, LEADERBOARD_CATEGORIES } from '../lib/categories.js';
import { clearCachePrefix } from '../lib/cache.js';
import { enforceRateLimit } from '../lib/rate-limit.js';

export const access = 'user';
export const methods = ['GET', 'POST'];

const MOTIVATIONS = new Set(['', 'Build a consistent habit', 'Learn a new skill', 'Improve performance', 'Compete with others', 'Achieve a personal goal', 'Challenge myself']);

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
    res.setHeader('Cache-Control', 'no-store');
    const auth = await requireSession(db, req);
    if (!auth.ok) return res.status(auth.status).json({ error: auth.error });
    const userId = Number(auth.user.id);

    if (req.method === 'POST') {
      const allowed = await enforceRateLimit(db, req, res, {
        scope: 'challenge-create', max: 5, windowSeconds: 300,
        identity: `user:${userId}`, globalMax: 100,
      });
      if (!allowed) return;
    }

    if (req.method === 'GET') {
      const result = await db.query(
        `SELECT id, category, subcategory, challenge_name, target_days, start_date, timezone,
                visibility, motivation, status, is_legacy, created_at, updated_at
         FROM user_challenges WHERE user_id = $1
         ORDER BY CASE WHEN status = 'active' THEN 0 ELSE 1 END, created_at DESC`,
        [userId]
      );
      return res.json({ challenges: (result.rows || []).map(row => ({
        ...row, id: Number(row.id), target_days: Number(row.target_days),
        start_date: String(row.start_date).slice(0, 10),
        is_legacy: Boolean(row.is_legacy)
      })) });
    }

    if (auth.user.role !== 'student') return res.status(403).json({ error: 'Only student accounts can create challenges.' });
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    let category = typeof body.category === 'string' ? body.category.trim() : '';
    const customCategory = typeof body.custom_category === 'string' ? body.custom_category.trim().slice(0, 60) : '';
    if (category === 'Customize Your Category') category = customCategory;
    const subcategory = typeof body.subcategory === 'string' ? body.subcategory.trim().slice(0, 80) : '';
    const name = typeof body.challenge_name === 'string' ? body.challenge_name.trim().slice(0, 100) : '';
    const days = Number(body.target_days);
    const visibility = body.visibility;
    const motivation = typeof body.motivation === 'string' ? body.motivation.trim() : '';
    const rawTimezone = typeof body.timezone === 'string' ? body.timezone.trim() : 'UTC';
    let timezone = 'UTC';
    try { new Intl.DateTimeFormat('en-US', { timeZone: rawTimezone }); timezone = rawTimezone; } catch (_) {}
    const isPersonal = !LEADERBOARD_CATEGORIES.includes(category) || category === 'Personal Goals & Habits';

    if (!category || category.length < 2 || category.length > 60) return res.status(400).json({ error: 'Enter a valid category.' });
    if (!isPersonal && !LEADERBOARD_CATEGORIES.includes(category)) return res.status(400).json({ error: 'Choose a valid category.' });
    if (!name || name.length < 2) return res.status(400).json({ error: 'Challenge name must contain at least 2 characters.' });
    if (!CHALLENGE_DURATIONS.includes(days)) return res.status(400).json({ error: 'Choose a supported duration.' });
    if (!['public', 'private'].includes(visibility)) return res.status(400).json({ error: 'Choose Public or Private visibility.' });
    if (isPersonal && visibility !== 'private') return res.status(400).json({ error: 'Personal and custom categories must be private.' });
    if (!MOTIVATIONS.has(motivation)) return res.status(400).json({ error: 'Choose a valid motivation.' });

    const active = await db.query("SELECT COUNT(*)::int AS total FROM user_challenges WHERE user_id = $1 AND status = 'active'", [userId]);
    if (Number(active.rows?.[0]?.total || 0) >= 5) return res.status(409).json({ error: 'You can have up to 5 active challenges. Pause or archive one before adding another.' });

    const today = todayInTimezone(timezone);
    const requestedDate = body.start_date ? cleanDate(body.start_date) : today;
    if (!requestedDate) return res.status(400).json({ error: 'Choose a valid start date.' });
    if (requestedDate > today) return res.status(400).json({ error: 'A challenge cannot start in the future.' });
    if (visibility === 'public' && requestedDate !== today) {
      return res.status(400).json({ error: 'Public challenges start today to keep leaderboard comparisons fair. Custom dates are available for private challenges.' });
    }
    const startDate = visibility === 'private' ? requestedDate : today;
    const result = await db.query(
      `WITH inserted_challenge AS (
         INSERT INTO user_challenges
           (user_id, category, subcategory, challenge_name, target_days, start_date, visibility, motivation, timezone, status)
         VALUES ($1, $2, $3, $4, $5, $6::date, $7, $8, $9, 'active')
         RETURNING id, category, subcategory, challenge_name, target_days, start_date, visibility, motivation, status, is_legacy, timezone
       ),
       inserted_attempt AS (
         INSERT INTO challenge_attempts (challenge_id, attempt_number, started_at)
         SELECT id, 1, start_date FROM inserted_challenge
         ON CONFLICT (challenge_id, attempt_number) DO NOTHING
         RETURNING challenge_id
       )
       SELECT * FROM inserted_challenge`,
      [userId, category, subcategory, name, days, startDate, visibility, motivation, timezone]
    );
    clearCachePrefix('lb:');
    return res.status(201).json({ challenge: { ...result.rows[0], id: Number(result.rows[0].id), target_days: Number(result.rows[0].target_days), start_date: String(result.rows[0].start_date).slice(0, 10) } });
  } catch (err) {
    console.error('GET/POST /api/challenges failed:', err.message);
    return res.status(500).json({ error: 'Could not load or create challenges.' });
  }
}
