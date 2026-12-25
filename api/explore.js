import { db } from 'hatchable';
import { requireSession } from '../lib/auth.js';
import { CHALLENGE_DURATIONS, LEADERBOARD_CATEGORIES } from '../lib/categories.js';
import { enforceRateLimit } from '../lib/rate-limit.js';

export const access = 'user';
export const methods = ['GET'];

const LIMIT = 30;

export default async function (req, res) {
  try {
    const auth = await requireSession(db, req);
    if (!auth.ok) return res.status(auth.status).json({ error: auth.error });
    const readLimit = await enforceRateLimit(db, req, res, {
      scope: 'explore-read', max: 60, windowSeconds: 60,
      identity: `user:${Number(auth.user.id)}`, globalMax: 3000,
    });
    if (!readLimit) return;

    const q = req.query || {};
    const category = typeof q.category === 'string' ? q.category : 'all';
    const rawDuration = typeof q.duration === 'string' ? q.duration : 'all';
    const duration = rawDuration === 'all' ? 'all' : Number(rawDuration);
    const subcategory = typeof q.subcategory === 'string' ? q.subcategory.trim().slice(0, 80) : '';
    const pageRaw = Number(q.page);
    const page = Number.isSafeInteger(pageRaw) && pageRaw > 0 ? Math.min(10000, pageRaw) : 1;
    const offset = (page - 1) * LIMIT;

    if (category !== 'all' && !LEADERBOARD_CATEGORIES.includes(category)) return res.status(400).json({ error: 'Choose a valid category.' });
    if (duration !== 'all' && (!Number.isInteger(duration) || !CHALLENGE_DURATIONS.includes(duration))) return res.status(400).json({ error: 'Choose a valid duration.' });

    const categoriesRes = await db.query(
      `SELECT category, COUNT(*)::int AS public_challenges,
        COUNT(DISTINCT user_id)::int AS public_participants
       FROM user_challenges
       WHERE visibility = 'public' AND status IN ('active','completed')
         AND category = ANY($1::text[])
       GROUP BY category ORDER BY category`,
      [LEADERBOARD_CATEGORIES.filter(value => value !== 'Personal Goals & Habits')]
    );
    const categories = (categoriesRes.rows || []).map(row => ({
      category: row.category,
      publicChallenges: Number(row.public_challenges),
      publicParticipants: Number(row.public_participants)
    }));

    if (category === 'all') {
      return res.json({
        mode: 'discovery',
        categories,
        availableDurations: [],
        challenges: [],
        message: 'Explore public communities. Choose a category to see goals and participants.'
      });
    }

    const params = [category];
    let where = "c.visibility = 'public' AND c.status IN ('active','completed') AND c.category = $1";
    if (duration !== 'all') {
      params.push(duration);
      where += ` AND c.target_days = $${params.length}`;
    }
    if (subcategory) {
      params.push(subcategory);
      where += ` AND c.subcategory = $${params.length}`;
    }

    const countRes = await db.query(
      `SELECT COUNT(*)::int AS total FROM user_challenges c JOIN tracker_users u ON u.id = c.user_id WHERE ${where}`,
      params
    );
    const total = Number(countRes.rows?.[0]?.total || 0);
    const listParams = [...params, LIMIT, offset];
    const result = await db.query(
      `SELECT c.id AS challenge_id, c.category, c.subcategory, c.challenge_name,
        c.target_days, c.status, c.created_at, c.current_attempt,
        u.name, u.username,
        COUNT(d.day_number) FILTER (WHERE d.status IN ('Solved','Revised'))::int AS completed,
        COUNT(d.day_number) FILTER (WHERE d.status = 'Solved')::int AS solved,
        COUNT(d.day_number) FILTER (WHERE d.status = 'Revised')::int AS revised,
        MAX(d.day_number) FILTER (WHERE d.status IN ('Solved','Revised'))::int AS last_completed_day
       FROM user_challenges c
       JOIN tracker_users u ON u.id = c.user_id AND u.role = 'student'
       LEFT JOIN challenge_days d ON d.challenge_id = c.id AND d.user_id = c.user_id AND d.attempt_number = c.current_attempt
       WHERE ${where}
       GROUP BY c.id, c.category, c.subcategory, c.challenge_name, c.target_days, c.status, c.created_at, c.current_attempt, u.name, u.username
       ORDER BY (COUNT(d.day_number) FILTER (WHERE d.status IN ('Solved','Revised'))::numeric / NULLIF(c.target_days,0)) DESC,
         COUNT(d.day_number) FILTER (WHERE d.status IN ('Solved','Revised')) DESC, c.created_at DESC
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      listParams
    );

    const challenges = (result.rows || []).map((row, index) => {
      const targetDays = Number(row.target_days);
      const completed = Number(row.completed) || 0;
      return {
        rank: duration === 'all' ? null : offset + index + 1,
        challengeId: Number(row.challenge_id),
        category: row.category,
        subcategory: row.subcategory || '',
        challengeName: row.challenge_name,
        targetDays,
        status: row.status,
        participant: { name: row.name, username: row.username },
        completed,
        solved: Number(row.solved) || 0,
        revised: Number(row.revised) || 0,
        percent: Math.min(100, Math.round(completed / Math.max(1, targetDays) * 100))
      };
    });

    const durationsRes = await db.query(
      `SELECT DISTINCT target_days FROM user_challenges
       WHERE visibility = 'public' AND status IN ('active','completed') AND category = $1
       ORDER BY target_days`,
      [category]
    );
    const subcategoriesRes = await db.query(
      `SELECT subcategory, COUNT(*)::int AS participants
       FROM user_challenges
       WHERE visibility = 'public' AND status IN ('active','completed') AND category = $1 AND subcategory <> ''
       GROUP BY subcategory ORDER BY participants DESC, subcategory LIMIT 30`,
      [category]
    );

    return res.json({
      mode: duration === 'all' ? 'discovery' : 'leaderboard',
      category,
      duration,
      categories,
      availableDurations: (durationsRes.rows || []).map(row => Number(row.target_days)),
      subcategories: (subcategoriesRes.rows || []).map(row => ({ name: row.subcategory, participants: Number(row.participants) })),
      challenges,
      pagination: { page, limit: LIMIT, total, totalPages: Math.max(1, Math.ceil(total / LIMIT)), hasNext: offset + LIMIT < total }
    });
  } catch (err) {
    console.error('GET /api/explore failed:', err.message);
    return res.status(500).json({ error: 'Could not load public challenge discovery.' });
  }
}
