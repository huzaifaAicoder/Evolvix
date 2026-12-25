import { db } from 'hatchable';
import { requireSession } from '../lib/auth.js';
import { getCache, setCache } from '../lib/cache.js';
import { CHALLENGE_DURATIONS, isLeaderboardCategory, LEADERBOARD_CATEGORIES } from '../lib/categories.js';
import { enforceRateLimit } from '../lib/rate-limit.js';

export const access = 'user';
export const methods = ['GET'];
const CACHE_TTL_MS = 10000;
const DEFAULT_LIMIT = 25;
const MAX_LIMIT = 100;

function parsePageParams(query) {
  const pageRaw = Number(query?.page);
  const limitRaw = Number(query?.limit);
  const page = Number.isSafeInteger(Math.floor(pageRaw)) && pageRaw >= 1 ? Math.min(10000, Math.floor(pageRaw)) : 1;
  const limit = Number.isFinite(limitRaw) && limitRaw >= 1 ? Math.min(MAX_LIMIT, Math.floor(limitRaw)) : DEFAULT_LIMIT;
  return { page, limit, offset: (page - 1) * limit };
}

export default async function (req, res) {
  try {
    const auth = await requireSession(db, req);
    if (!auth.ok) return res.status(auth.status).json({ error: auth.error });
    const readLimit = await enforceRateLimit(db, req, res, {
      scope: 'leaderboard-read', max: 60, windowSeconds: 60,
      identity: `user:${Number(auth.user.id)}`, globalMax: 3000,
    });
    if (!readLimit) return;

    const query = req.query || {};
    let category = '';
    let duration = null;
    const admin = auth.user.role === 'faculty';

    if (admin) {
      category = typeof query.category === 'string' ? query.category : 'all';
      const rawDuration = typeof query.duration === 'string' ? query.duration : 'all';
      duration = rawDuration === 'all' ? 'all' : Number(rawDuration);
      if ((category !== 'all' && !LEADERBOARD_CATEGORIES.includes(category)) ||
          (duration !== 'all' && (!Number.isInteger(duration) || !CHALLENGE_DURATIONS.includes(duration)))) {
        return res.status(400).json({ error: 'Invalid leaderboard filter.' });
      }
      if (category === 'all' || duration === 'all') {
        return res.json({ leaderboard: [], cohort: { category, duration }, discovery_only: true, message: 'Choose one category and one duration to compare participants fairly.', pagination: { page: 1, limit: DEFAULT_LIMIT, total: 0, totalPages: 1, hasNext: false, hasPrev: false } });
      }
    } else {
      const requestedChallengeId = Number(query.challenge_id);
      const own = await db.query(
        `SELECT category, target_days, visibility
         FROM user_challenges
         WHERE user_id = $1
           AND ($2::bigint IS NULL OR id = $2)
         ORDER BY created_at ASC LIMIT 1`,
        [Number(auth.user.id), Number.isInteger(requestedChallengeId) && requestedChallengeId > 0 ? requestedChallengeId : null]
      );
      const ownChallenge = own.rows?.[0];
      if (!ownChallenge) {
        return res.json({ leaderboard: [], cohort: { category: null, duration: null }, pagination: { page: 1, limit: DEFAULT_LIMIT, total: 0, totalPages: 1, hasNext: false, hasPrev: false }, message: 'Create a challenge to see its matching leaderboard.' });
      }
      category = ownChallenge.category;
      duration = Number(ownChallenge.target_days);
      if (!isLeaderboardCategory(category)) {
        return res.json({ leaderboard: [], cohort: { category, duration }, pagination: { page: 1, limit: DEFAULT_LIMIT, total: 0, totalPages: 1, hasNext: false, hasPrev: false }, message: 'This personal or custom category is private and has no public competitive ranking.' });
      }
    }

    const { page, limit, offset } = parsePageParams(query);
    const cacheKey = `lb:v3:${admin ? 'admin' : Number(auth.user.id)}:c=${category}:d=${duration}:p=${page}:l=${limit}`;
    const cached = getCache(cacheKey);
    if (cached) return res.json({ ...cached, cached: true });

    const params = [category, duration];
    const base = `WITH base AS (
      SELECT c.id AS challenge_id, c.user_id, c.category, c.subcategory,
             c.challenge_name, c.target_days, c.current_attempt, c.start_date, c.timezone,
             CASE WHEN MAX(d.day_number) FILTER (WHERE d.status IN ('Solved','Revised')) IS NULL THEN 0
                  WHEN MAX(d.day_number) FILTER (WHERE d.status IN ('Solved','Revised')) < GREATEST(1, (timezone(c.timezone, now())::date - c.start_date) + 1) - 1 THEN 0
                  ELSE c.current_streak END::int AS current_streak,
             c.longest_streak,
             u.name, u.username,
             COUNT(d.day_number) FILTER (WHERE d.status IN ('Solved','Revised'))::int AS completed_count,
             COUNT(d.day_number) FILTER (WHERE d.status = 'Solved')::int AS solved_count,
             COUNT(d.day_number) FILTER (WHERE d.status = 'Revised')::int AS revised_count,
             MAX(d.day_number) FILTER (WHERE d.status IN ('Solved','Revised'))::int AS last_completed_day
      FROM user_challenges c
      JOIN tracker_users u ON u.id = c.user_id AND u.role = 'student'
      LEFT JOIN challenge_days d
        ON d.challenge_id = c.id AND d.user_id = c.user_id
       AND d.attempt_number = c.current_attempt
      WHERE c.visibility = 'public' AND c.status IN ('active','completed')
        AND c.category = $1 AND c.target_days = $2
      GROUP BY c.id, c.user_id, c.category, c.subcategory, c.challenge_name,
               c.target_days, c.current_attempt, c.start_date, c.timezone, c.current_streak, c.longest_streak, u.name, u.username
    ) `;
    const countRes = await db.query(`${base} SELECT COUNT(*)::int AS total FROM base`, params);
    const total = Number(countRes.rows?.[0]?.total || 0);
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const pageParams = [...params, limit, offset];
    const pageRes = await db.query(
      `${base}
       SELECT b.*, COALESCE(b.current_streak,0)::int AS current_streak
       FROM base b
       ORDER BY (b.completed_count::numeric / NULLIF(b.target_days,0)) DESC,
         b.completed_count DESC, COALESCE(b.current_streak,0) DESC, b.name ASC, b.challenge_id ASC
       LIMIT $3 OFFSET $4`,
      pageParams
    );
    const leaderboard = (pageRes.rows || []).map((row, idx) => {
      const targetDays = Number(row.target_days);
      const completed = Number(row.completed_count) || 0;
      return {
        rank: offset + idx + 1,
        challengeId: Number(row.challenge_id),
        challengeName: row.challenge_name,
        subcategory: row.subcategory || '',
        targetDays,
        user: { name: row.name, username: row.username, category: row.category, role: 'student' },
        solved: Number(row.solved_count) || 0,
        revised: Number(row.revised_count) || 0,
        completed,
        pending: Math.max(0, targetDays - completed),
        percent: Math.min(100, Math.round((completed / targetDays) * 100)),
        currentStreak: Number(row.current_streak) || 0
      };
    });
    const payload = {
      leaderboard,
      cohort: { category, duration },
      pagination: { page, limit, total, totalPages, hasNext: page < totalPages, hasPrev: page > 1 }
    };
    setCache(cacheKey, payload, CACHE_TTL_MS);
    res.setHeader('Cache-Control', 'private, max-age=10');
    return res.json({ ...payload, cached: false });
  } catch (err) {
    console.error('API /api/leaderboard failed:', err.message);
    return res.status(500).json({ error: 'Failed to load leaderboard.' });
  }
}
