import { db } from 'hatchable';
import { requireSession } from '../lib/auth.js';
import { clearCachePrefix } from '../lib/cache.js';
import { LEADERBOARD_CATEGORIES } from '../lib/categories.js';
import { enforceRateLimit } from '../lib/rate-limit.js';

export const access = 'user';
export const methods = ['POST', 'PUT'];

function todayInTimezone(timezone) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: timezone || 'UTC', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

export default async function (req, res) {
  try {
    const auth = await requireSession(db, req);
    if (!auth.ok) return res.status(auth.status).json({ error: auth.error });
    const userId = Number(auth.user.id);
    // Throttle before any caller-controlled database lookup, including invalid IDs.
    const allowed = await enforceRateLimit(db, req, res, {
      scope: 'challenge-action', max: 20, windowSeconds: 60,
      identity: `user:${userId}`, globalMax: 500,
    });
    if (!allowed) return;

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const challengeId = Number(body.challenge_id);
    if (!Number.isInteger(challengeId) || challengeId < 1) return res.status(400).json({ error: 'A valid challenge_id is required.' });

    const found = await db.query(
      'SELECT id, status, current_attempt, timezone FROM user_challenges WHERE id = $1 AND user_id = $2 LIMIT 1',
      [challengeId, userId]
    );
    const challenge = found.rows?.[0];
    if (!challenge) return res.status(404).json({ error: 'Challenge not found.' });

    if (req.method === 'PUT') {
      const visibility = body.visibility;
      if (!['public', 'private'].includes(visibility)) return res.status(400).json({ error: 'Choose Public or Private.' });
      const meta = await db.query('SELECT category FROM user_challenges WHERE id = $1', [challengeId]);
      const category = meta.rows?.[0]?.category;
      if (visibility === 'public' && (!LEADERBOARD_CATEGORIES.includes(category) || category === 'Personal Goals & Habits')) {
        return res.status(400).json({ error: 'Personal and custom categories cannot be made public.' });
      }
      await db.query('UPDATE user_challenges SET visibility = $1, updated_at = now() WHERE id = $2 AND user_id = $3', [visibility, challengeId, userId]);
      clearCachePrefix('lb:');
      return res.json({ success: true, visibility });
    }

    const action = body.action;
    if (action === 'restart') {
      if (challenge.status !== 'active') return res.status(409).json({ error: 'Only active challenges can be restarted.' });
      const currentAttempt = Number(challenge.current_attempt || 1);
      const statsRes = await db.query(
        'SELECT day_number, status FROM challenge_days WHERE challenge_id = $1 AND attempt_number = $2 ORDER BY day_number',
        [challengeId, currentAttempt]
      );
      let completed = 0;
      let longest = 0;
      let running = 0;
      for (const row of (statsRes.rows || [])) {
        if (row.status === 'Solved' || row.status === 'Revised') {
          completed++;
          running++;
          longest = Math.max(longest, running);
        } else {
          running = 0;
        }
      }
      const nextAttempt = currentAttempt + 1;
      const restartDate = todayInTimezone(challenge.timezone);
      await db.transaction([
        {
          sql: `UPDATE challenge_attempts SET ended_at = $1::date, completed_days = $2,
            longest_streak = $3, status = 'restarted'
           WHERE challenge_id = $4 AND attempt_number = $5`,
          params: [restartDate, completed, longest, challengeId, currentAttempt]
        },
        {
          sql: 'INSERT INTO challenge_attempts (challenge_id, attempt_number, started_at) VALUES ($1, $2, $3::date)',
          params: [challengeId, nextAttempt, restartDate]
        },
        {
          sql: 'UPDATE user_challenges SET current_attempt = $1, start_date = $2::date, current_streak = 0, updated_at = now() WHERE id = $3 AND user_id = $4',
          params: [nextAttempt, restartDate, challengeId, userId]
        }
      ]);
      clearCachePrefix('lb:');
      return res.json({ success: true, attempt_number: nextAttempt, message: 'A fresh attempt has started. Your previous attempt and earned badges are preserved.' });
    }

    if (action === 'pause' || action === 'resume' || action === 'archive') {
      const nextStatus = action === 'pause' ? 'paused' : action === 'resume' ? 'active' : 'archived';
      if (action === 'resume' && challenge.status !== 'paused') return res.status(409).json({ error: 'Only paused challenges can be resumed.' });
      if (action === 'pause' && challenge.status !== 'active') return res.status(409).json({ error: 'Only active challenges can be paused.' });
      if (action === 'archive' && challenge.status === 'archived') return res.status(409).json({ error: 'Challenge is already archived.' });
      if (action === 'resume') {
        const active = await db.query("SELECT COUNT(*)::int AS total FROM user_challenges WHERE user_id = $1 AND status = 'active'", [userId]);
        if (Number(active.rows?.[0]?.total || 0) >= 5) return res.status(409).json({ error: 'You can have up to 5 active challenges.' });
      }
      await db.query('UPDATE user_challenges SET status = $1, updated_at = now() WHERE id = $2 AND user_id = $3', [nextStatus, challengeId, userId]);
      clearCachePrefix('lb:');
      return res.json({ success: true, status: nextStatus });
    }

    return res.status(400).json({ error: 'Unknown challenge action.' });
  } catch (err) {
    console.error('Challenge action failed:', err.message);
    return res.status(500).json({ error: 'Could not update this challenge.' });
  }
}
