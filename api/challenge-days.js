import { db } from 'hatchable';
import { requireSession } from '../lib/auth.js';
import { MAX_TARGET_DAYS, VALID_STATUSES, buildFullDaysList, clampTargetDays, computeStats } from '../lib/stats.js';
import { clearCachePrefix } from '../lib/cache.js';
import { enforceRateLimit } from '../lib/rate-limit.js';

export const access = 'user';
export const methods = ['GET', 'PUT', 'DELETE'];

const MILESTONES = [
  [3, 'The First Spark'], [7, 'The First Flame'], [9, 'Momentum Maker'],
  [11, 'Double Digit Dominator'], [15, 'The Determined'], [21, 'Habit Architect'],
  [30, 'The Monthly Champion'], [45, 'The Relentless'], [60, 'The Unstoppable'],
  [75, 'The Iron Will'], [90, 'The Legendary'], [100, 'The Century Club'],
  [111, 'The 111 Club'], [150, 'The Elite'], [180, 'The Half-Year Hero'],
  [200, 'Beyond Limits'], [270, 'The Grandmaster'], [300, 'The Immortal Streak'],
  [365, 'The Year Legend']
];

function cleanDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value.trim()) ? value.trim() : null;
}

function expectedChallengeDay(startDate, timezone) {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: timezone || 'UTC', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const [sy, sm, sd] = String(startDate).slice(0, 10).split('-').map(Number);
  const [ty, tm, td] = today.split('-').map(Number);
  if (!sy || !sm || !sd || !ty || !tm || !td) return 1;
  return Math.max(1, Math.floor((Date.UTC(ty, tm - 1, td) - Date.UTC(sy, sm - 1, sd)) / 86400000) + 1);
}

export default async function (req, res) {
  try {
    res.setHeader('Cache-Control', 'no-store');
    const auth = await requireSession(db, req);
    if (!auth.ok) return res.status(auth.status).json({ error: auth.error });
    const userId = Number(auth.user.id);
    if (req.method !== 'GET') {
      const allowed = await enforceRateLimit(db, req, res, {
        scope: 'challenge-day-write', max: 60, windowSeconds: 60,
        identity: `user:${userId}`, globalMax: 2000,
      });
      if (!allowed) return;
    }
    const challengeId = Number(req.query?.challenge_id);
    if (!Number.isInteger(challengeId) || challengeId < 1) return res.status(400).json({ error: 'A valid challenge_id is required.' });

    const challengeRes = await db.query(
      'SELECT id, target_days, status, current_attempt, is_legacy, start_date, timezone, current_streak, longest_streak FROM user_challenges WHERE id = $1 AND user_id = $2 LIMIT 1',
      [challengeId, userId]
    );
    const challenge = challengeRes.rows?.[0];
    if (!challenge) return res.status(404).json({ error: 'Challenge not found.' });
    const total = clampTargetDays(challenge.target_days);
    const attemptNumber = Number(challenge.current_attempt || 1);
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: challenge.timezone || 'UTC', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    const expectedDay = expectedChallengeDay(challenge.start_date, challenge.timezone);

    if (req.method === 'GET') {
      const result = await db.query(
        'SELECT day_number, problem_name, topic_tag, subtopic, learning_type, tags, status, notes, solved_date, updated_at FROM challenge_days WHERE challenge_id = $1 AND user_id = $2 AND attempt_number = $3 ORDER BY day_number',
        [challengeId, userId, attemptNumber]
      );
      const days = buildFullDaysList(result.rows || [], total);
      const stats = computeStats(days, total, expectedChallengeDay(challenge.start_date, challenge.timezone));
      stats.longestStreak = Math.max(stats.longestStreak, Number(challenge.longest_streak || 0));
      const badgeResult = await db.query('SELECT milestone_days, badge_name, earned_at FROM challenge_badges WHERE challenge_id = $1 ORDER BY milestone_days', [challengeId]);
      return res.json({ days, stats, attempt_number: attemptNumber, badges: badgeResult.rows || [], challenge: { id: challengeId, target_days: total } });
    }

    if (challenge.status !== 'active') return res.status(409).json({ error: 'Only active challenges can be edited.' });
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const dayNumber = Number(body.day_number || req.query?.day_number);
    if (!Number.isInteger(dayNumber) || dayNumber < 1 || dayNumber > total || dayNumber > MAX_TARGET_DAYS) return res.status(400).json({ error: 'Day number is outside this challenge.' });
    if (dayNumber > expectedDay) return res.status(409).json({ error: `Day ${dayNumber} is not available yet. Today is Day ${expectedDay} of this challenge.` });
    if (req.method === 'DELETE' && dayNumber < expectedDay) return res.status(409).json({ error: 'Past challenge days are locked to preserve your progress history.' });

    const writes = [];
    if (req.method === 'DELETE') {
      writes.push({
        sql: 'DELETE FROM challenge_days WHERE challenge_id = $1 AND user_id = $2 AND attempt_number = $3 AND day_number = $4',
        params: [challengeId, userId, attemptNumber, dayNumber]
      });
      if (challenge.is_legacy) {
        writes.push({
          sql: 'DELETE FROM dsa_days WHERE user_id = $1 AND day_number = $2',
          params: [userId, dayNumber]
        });
      }
    } else {
      const problemName = typeof body.problem_name === 'string' ? body.problem_name.trim().slice(0, 180) : '';
      const topicTag = typeof body.topic_tag === 'string' ? body.topic_tag.trim().slice(0, 60) : '';
      const subtopic = typeof body.subtopic === 'string' ? body.subtopic.trim().slice(0, 120) : '';
      const learningType = ['Theory', 'Practice', 'Revision', 'Project', 'Reading', 'Other'].includes(body.learning_type) ? body.learning_type : '';
      const tags = Array.isArray(body.tags) ? [...new Set(body.tags.filter(tag => typeof tag === 'string').map(tag => tag.trim().replace(/^#/, '').slice(0, 32)).filter(Boolean))].slice(0, 10) : [];
      const status = VALID_STATUSES.includes(body.status) ? body.status : 'Pending';
      const notes = typeof body.notes === 'string' ? body.notes.trim().slice(0, 3000) : '';
      const priorRes = await db.query(
        'SELECT status, solved_date FROM challenge_days WHERE challenge_id = $1 AND user_id = $2 AND attempt_number = $3 AND day_number = $4 LIMIT 1',
        [challengeId, userId, attemptNumber, dayNumber]
      );
      const prior = priorRes.rows?.[0] || null;
      if (dayNumber > expectedDay) {
        return res.status(409).json({ error: `Day ${dayNumber} is not available yet. Today is Day ${expectedDay} of this challenge.` });
      }
      if (dayNumber < expectedDay && (status === 'Solved' || status === 'Revised') && (!prior || !['Solved', 'Revised'].includes(prior.status))) {
        return res.status(409).json({ error: 'Past days cannot be newly marked complete. Please record your progress on its actual challenge day.' });
      }
      if (dayNumber < expectedDay && prior && status !== prior.status) {
        return res.status(409).json({ error: 'The completion status of a past day is locked to preserve an honest progress history.' });
      }
      let solvedDate = null;
      if (status === 'Solved' || status === 'Revised') {
        solvedDate = dayNumber < expectedDay && prior?.solved_date
          ? String(prior.solved_date).slice(0, 10)
          : today;
      }
      const values = [challengeId, userId, attemptNumber, dayNumber, problemName, topicTag, subtopic, learningType, JSON.stringify(tags), status, notes, solvedDate];
      writes.push({
        sql: `INSERT INTO challenge_days
          (challenge_id, user_id, attempt_number, day_number, problem_name, topic_tag, subtopic, learning_type, tags, status, notes, solved_date, updated_at)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10, $11, $12, now())
          ON CONFLICT (challenge_id, attempt_number, day_number) DO UPDATE SET
            problem_name = EXCLUDED.problem_name, topic_tag = EXCLUDED.topic_tag,
            subtopic = EXCLUDED.subtopic, learning_type = EXCLUDED.learning_type,
            tags = EXCLUDED.tags, status = EXCLUDED.status, notes = EXCLUDED.notes,
            solved_date = EXCLUDED.solved_date, updated_at = now()`,
        params: values
      });
      if (challenge.is_legacy) {
        writes.push({
          sql: `INSERT INTO dsa_days (user_id, username, display_name, day_number, problem_name, topic_tag, subtopic, learning_type, tags, status, notes, solved_date, updated_at)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10, $11, $12, now())
            ON CONFLICT (user_id, day_number) DO UPDATE SET
              username = EXCLUDED.username, display_name = EXCLUDED.display_name,
              problem_name = EXCLUDED.problem_name, topic_tag = EXCLUDED.topic_tag,
              subtopic = EXCLUDED.subtopic, learning_type = EXCLUDED.learning_type,
              tags = EXCLUDED.tags, status = EXCLUDED.status, notes = EXCLUDED.notes,
              solved_date = EXCLUDED.solved_date, updated_at = now()`,
          params: [userId, auth.user.username, auth.user.name, dayNumber, problemName, topicTag, subtopic, learningType, JSON.stringify(tags), status, notes, solvedDate]
        });
      }
    }
    writes.push(
      { sql: 'UPDATE user_challenges SET updated_at = now() WHERE id = $1 AND user_id = $2', params: [challengeId, userId] },
      { sql: 'UPDATE tracker_users SET last_active_at = now() WHERE id = $1', params: [userId] }
    );
    await db.transaction(writes);
    clearCachePrefix('lb:');
    const result = await db.query(
      'SELECT day_number, problem_name, topic_tag, subtopic, learning_type, tags, status, notes, solved_date, updated_at FROM challenge_days WHERE challenge_id = $1 AND user_id = $2 AND attempt_number = $3 ORDER BY day_number',
      [challengeId, userId, attemptNumber]
    );
    const days = buildFullDaysList(result.rows || [], total);
    const stats = computeStats(days, total, expectedChallengeDay(challenge.start_date, challenge.timezone));
    stats.longestStreak = Math.max(stats.longestStreak, Number(challenge.longest_streak || 0));
    await db.query(
      'UPDATE user_challenges SET current_streak = $1, longest_streak = GREATEST(longest_streak, $2) WHERE id = $3 AND user_id = $4',
      [stats.currentStreak, stats.longestStreak, challengeId, userId]
    );
    const newBadges = [];
    const badgeWrites = MILESTONES
      .filter(([milestone]) => milestone <= total && stats.currentStreak >= milestone)
      .map(([milestone, badgeName]) => ({
        sql: `INSERT INTO challenge_badges (challenge_id, milestone_days, badge_name)
          VALUES ($1, $2, $3) ON CONFLICT (challenge_id, milestone_days) DO NOTHING
          RETURNING milestone_days, badge_name, earned_at`,
        params: [challengeId, milestone, badgeName]
      }));
    if (badgeWrites.length) {
      const badgeTransaction = await db.transaction(badgeWrites);
      for (const result of (badgeTransaction.results || [])) {
        if (result.rows?.[0]) newBadges.push(result.rows[0]);
      }
    }
    const badgeResult = await db.query('SELECT milestone_days, badge_name, earned_at FROM challenge_badges WHERE challenge_id = $1 ORDER BY milestone_days', [challengeId]);
    const day = days[dayNumber - 1];
    return res.json({ day, days, stats, badges: badgeResult.rows || [], new_badges: newBadges, attempt_number: attemptNumber });
  } catch (err) {
    console.error('Challenge day operation failed:', err.message);
    return res.status(500).json({ error: 'Could not save challenge progress.' });
  }
}
