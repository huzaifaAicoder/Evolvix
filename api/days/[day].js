import { db } from 'hatchable';
import {
  MAX_TARGET_DAYS,
  TOTAL_DAYS,
  VALID_STATUSES,
  buildFullDaysList,
  clampTargetDays,
  computeStats,
} from '../../lib/stats.js';
import { requireSession } from '../../lib/auth.js';
import { clearCachePrefix } from '../../lib/cache.js';
import { enforceRateLimit } from '../../lib/rate-limit.js';

export const access = 'user';
export const methods = ['GET', 'PUT', 'DELETE'];

function parseDayNumber(raw) {
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1 || n > MAX_TARGET_DAYS) return null;
  return n;
}

function sanitizeDate(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return null;
  return trimmed;
}

async function getUserTargetDays(userId) {
  const res = await db.query(
    'SELECT target_days FROM user_challenge_prefs WHERE user_id = $1 LIMIT 1',
    [userId]
  );
  const row = res.rows && res.rows[0];
  return row ? clampTargetDays(row.target_days) : TOTAL_DAYS;
}

function challengeDayToday(startDate, timezone) {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: timezone || 'UTC', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const [sy, sm, sd] = String(startDate || today).slice(0, 10).split('-').map(Number);
  const [ty, tm, td] = today.split('-').map(Number);
  if (!sy || !sm || !sd || !ty || !tm || !td) return 1;
  return Math.max(1, Math.floor((Date.UTC(ty, tm - 1, td) - Date.UTC(sy, sm - 1, sd)) / 86400000) + 1);
}

export default async function (req, res) {
  const dayNumber = parseDayNumber(req.params.day);
  if (!dayNumber) {
    return res
      .status(400)
      .json({ error: `Day number must be an integer between 1 and ${MAX_TARGET_DAYS}.` });
  }

  try {
    res.setHeader('Cache-Control', 'no-store');
    const auth = await requireSession(db, req);
    if (!auth.ok) {
      return res.status(auth.status).json({ error: auth.error });
    }
    const actor = auth.user;
    // STRICT PRIVACY: writes are ALWAYS scoped to the authenticated session user
    const userId = Number(actor.id);
    const targetDays = await getUserTargetDays(userId);
    const activeChallengeRes = await db.query(
      "SELECT start_date, timezone FROM user_challenges WHERE user_id = $1 AND status = 'active' ORDER BY created_at DESC LIMIT 1",
      [userId]
    );
    const legacyPrefsRes = activeChallengeRes.rows?.[0] ? null : await db.query(
      'SELECT start_date FROM user_challenge_prefs WHERE user_id = $1 LIMIT 1', [userId]
    );
    const challengeClock = activeChallengeRes.rows?.[0] || { start_date: legacyPrefsRes?.rows?.[0]?.start_date || '2026-12-19', timezone: 'UTC' };
    const currentChallengeDay = challengeDayToday(challengeClock.start_date, challengeClock.timezone);

    if (req.method === 'PUT' || req.method === 'DELETE') {
      const allowed = await enforceRateLimit(db, req, res, {
        scope: 'legacy-day-write', max: 60, windowSeconds: 60,
        identity: `user:${userId}`, globalMax: 2000,
      });
      if (!allowed) return;
    }

    if (dayNumber > targetDays) {
      return res.status(400).json({
        error: `Day ${dayNumber} exceeds your configured target of ${targetDays} days.`,
      });
    }
    if (req.method !== 'GET' && dayNumber > currentChallengeDay) {
      return res.status(409).json({ error: `Day ${dayNumber} is not available yet. Today is Day ${currentChallengeDay} of this challenge.` });
    }
    if (req.method === 'DELETE' && dayNumber < currentChallengeDay) {
      return res.status(409).json({ error: 'Past challenge days are locked to preserve your progress history.' });
    }

    if (req.method === 'GET') {
      const result = await db.query(
        'SELECT day_number, problem_name, topic_tag, subtopic, learning_type, tags, status, notes, solved_date, updated_at FROM dsa_days WHERE user_id = $1 AND day_number = $2',
        [userId, dayNumber]
      );
      const row = result.rows && result.rows[0];
      const day = row
        ? {
            day_number: Number(row.day_number),
            problem_name: row.problem_name || '',
            topic_tag: row.topic_tag || '',
            subtopic: row.subtopic || '',
            learning_type: row.learning_type || '',
            tags: Array.isArray(row.tags) ? row.tags : [],
            status: VALID_STATUSES.includes(row.status) ? row.status : 'Pending',
            notes: row.notes || '',
            solved_date: row.solved_date
              ? String(row.solved_date).slice(0, 10)
              : '',
            updated_at: row.updated_at
              ? new Date(row.updated_at).toISOString()
              : null,
          }
        : {
            day_number: dayNumber,
            problem_name: '',
            topic_tag: '',
            subtopic: '',
            learning_type: '',
            tags: [],
            status: 'Pending',
            notes: '',
            solved_date: '',
            updated_at: null,
          };
      return res.json({ day });
    }

    if (req.method === 'PUT') {
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const problemName =
        typeof body.problem_name === 'string'
          ? body.problem_name.trim().slice(0, 180)
          : '';
      const topicTag =
        typeof body.topic_tag === 'string'
          ? body.topic_tag.trim().slice(0, 60)
          : '';
      const subtopic =
        typeof body.subtopic === 'string' ? body.subtopic.trim().slice(0, 120) : '';
      const learningType = ['Theory', 'Practice', 'Revision', 'Project', 'Reading', 'Other'].includes(body.learning_type)
        ? body.learning_type
        : '';
      const tags = Array.isArray(body.tags)
        ? [...new Set(body.tags.filter((tag) => typeof tag === 'string').map((tag) => tag.trim().replace(/^#/, '').slice(0, 32)).filter(Boolean))].slice(0, 10)
        : [];
      const status = VALID_STATUSES.includes(body.status)
        ? body.status
        : 'Pending';
      const priorRes = await db.query(
        'SELECT status, solved_date FROM dsa_days WHERE user_id = $1 AND day_number = $2 LIMIT 1',
        [userId, dayNumber]
      );
      const prior = priorRes.rows?.[0] || null;
      if (dayNumber < currentChallengeDay && (status === 'Solved' || status === 'Revised') && (!prior || !['Solved', 'Revised'].includes(prior.status))) {
        return res.status(409).json({ error: 'Past days cannot be newly marked complete. Please record your progress on its actual challenge day.' });
      }
      if (dayNumber < currentChallengeDay && prior && status !== prior.status) {
        return res.status(409).json({ error: 'The completion status of a past day is locked to preserve an honest progress history.' });
      }
      const notes =
        typeof body.notes === 'string' ? body.notes.trim().slice(0, 3000) : '';
      let solvedDate = null;
      if (status === 'Solved' || status === 'Revised') {
        solvedDate = dayNumber < currentChallengeDay && prior?.solved_date
          ? String(prior.solved_date).slice(0, 10)
          : new Intl.DateTimeFormat('en-CA', { timeZone: challengeClock.timezone || 'UTC', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
      }

      const upsertRes = await db.query(
        `INSERT INTO dsa_days (user_id, username, display_name, day_number, problem_name, topic_tag, subtopic, learning_type, tags, status, notes, solved_date, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10, $11, $12, now())
         ON CONFLICT (user_id, day_number) DO UPDATE SET
           username = EXCLUDED.username,
           display_name = EXCLUDED.display_name,
           problem_name = EXCLUDED.problem_name,
           topic_tag = EXCLUDED.topic_tag,
           subtopic = EXCLUDED.subtopic,
           learning_type = EXCLUDED.learning_type,
           tags = EXCLUDED.tags,
           status = EXCLUDED.status,
           notes = EXCLUDED.notes,
           solved_date = EXCLUDED.solved_date,
           updated_at = now()
         RETURNING day_number, problem_name, topic_tag, subtopic, learning_type, tags, status, notes, solved_date, updated_at`,
        [
          userId,
          actor.username,
          actor.name,
          dayNumber,
          problemName,
          topicTag,
          subtopic,
          learningType,
          JSON.stringify(tags),
          status,
          notes,
          solvedDate,
        ]
      );

      await db.query(
        'UPDATE tracker_users SET last_active_at = now() WHERE id = $1',
        [userId]
      );

      clearCachePrefix('lb:');
      clearCachePrefix('faculty:');

      const saved = upsertRes.rows[0];
      const allRes = await db.query(
        'SELECT day_number, problem_name, topic_tag, subtopic, learning_type, tags, status, notes, solved_date, updated_at FROM dsa_days WHERE user_id = $1 ORDER BY day_number ASC',
        [userId]
      );
      const days = buildFullDaysList(allRes.rows || [], targetDays);
      const stats = computeStats(days, targetDays);

      return res.json({
        day: {
          day_number: Number(saved.day_number),
          problem_name: saved.problem_name || '',
          topic_tag: saved.topic_tag || '',
          subtopic: saved.subtopic || '',
          learning_type: saved.learning_type || '',
          tags: Array.isArray(saved.tags) ? saved.tags : [],
          status: saved.status,
          notes: saved.notes || '',
          solved_date: saved.solved_date
            ? String(saved.solved_date).slice(0, 10)
            : '',
          updated_at: saved.updated_at
            ? new Date(saved.updated_at).toISOString()
            : null,
        },
        stats,
      });
    }

    if (req.method === 'DELETE') {
      await db.query(
        'DELETE FROM dsa_days WHERE user_id = $1 AND day_number = $2',
        [userId, dayNumber]
      );
      await db.query(
        'UPDATE tracker_users SET last_active_at = now() WHERE id = $1',
        [userId]
      );
      clearCachePrefix('lb:');
      clearCachePrefix('faculty:');

      const allRes = await db.query(
        'SELECT day_number, problem_name, topic_tag, subtopic, learning_type, tags, status, notes, solved_date, updated_at FROM dsa_days WHERE user_id = $1 ORDER BY day_number ASC',
        [userId]
      );
      const days = buildFullDaysList(allRes.rows || [], targetDays);
      const stats = computeStats(days, targetDays);
      return res.json({
        day: {
          day_number: dayNumber,
          problem_name: '',
          topic_tag: '',
          subtopic: '',
          learning_type: '',
          tags: [],
          status: 'Pending',
          notes: '',
          solved_date: '',
          updated_at: null,
        },
        stats,
      });
    }
  } catch (err) {
    console.error('API /api/days/[day] failed:', err.message);
    return res.status(500).json({ error: 'Database operation failed.' });
  }
}
