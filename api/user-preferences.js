import { db } from 'hatchable';
import {
  MAX_TARGET_DAYS,
  MIN_TARGET_DAYS,
  TOTAL_DAYS,
  clampTargetDays,
} from '../lib/stats.js';
import { CHALLENGE_DURATIONS } from '../lib/categories.js';
import { requireSession } from '../lib/auth.js';
import { clearCachePrefix } from '../lib/cache.js';
import { enforceRateLimit } from '../lib/rate-limit.js';

export const access = 'user';
export const methods = ['GET', 'PUT'];

function sanitizeDate(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return null;
  return trimmed;
}

export default async function (req, res) {
  try {
    res.setHeader('Cache-Control', 'no-store');
    const auth = await requireSession(db, req);
    if (!auth.ok) {
      return res.status(auth.status).json({ error: auth.error });
    }
    const actor = auth.user;
    // STRICTLY scoped to the authenticated user's own ID
    const userId = Number(actor.id);

    if (req.method === 'PUT') {
      const allowed = await enforceRateLimit(db, req, res, {
        scope: 'user-preferences-write', max: 20, windowSeconds: 60,
        identity: `user:${userId}`, globalMax: 1000,
      });
      if (!allowed) return;
    }

    if (req.method === 'GET') {
      const [prefRes, settingsRes] = await Promise.all([
        db.query(
          'SELECT start_date, custom_title, target_days, updated_at FROM user_challenge_prefs WHERE user_id = $1 LIMIT 1',
          [userId]
        ),
        db.query(
          'SELECT challenge_title, start_date FROM challenge_settings WHERE id = 1'
        ),
      ]);
      const pref = prefRes.rows && prefRes.rows[0];
      const base = (settingsRes.rows && settingsRes.rows[0]) || null;
      const defaultStart =
        base && base.start_date
          ? String(base.start_date).slice(0, 10)
          : '2026-12-19';

      return res.json({
        preferences: {
          start_date:
            pref && pref.start_date
              ? String(pref.start_date).slice(0, 10)
              : defaultStart,
          custom_title: pref && pref.custom_title ? pref.custom_title : '',
          target_days: pref ? clampTargetDays(pref.target_days) : TOTAL_DAYS,
          updated_at:
            pref && pref.updated_at
              ? new Date(pref.updated_at).toISOString()
              : null,
        },
        defaults: {
          challenge_title: (base && base.challenge_title) || '111-Day DSA in C Tracker',
          start_date: defaultStart,
          target_days: TOTAL_DAYS,
        },
      });
    }

    // PUT: save only the current user's own challenge preferences
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const rawTarget = Number(body.target_days);
    if (
      !Number.isInteger(rawTarget) ||
      rawTarget < MIN_TARGET_DAYS ||
      rawTarget > MAX_TARGET_DAYS ||
      !CHALLENGE_DURATIONS.includes(rawTarget)
    ) {
      return res.status(400).json({
        error: 'Choose one of the available challenge durations.'
      });
    }

    const startDate = sanitizeDate(body.start_date);
    if (!startDate) {
      return res.status(400).json({
        error: 'Start date must be a valid date (YYYY-MM-DD).',
      });
    }

    const customTitle =
      typeof body.custom_title === 'string'
        ? body.custom_title.trim().slice(0, 100)
        : '';

    const upsertRes = await db.query(
      `INSERT INTO user_challenge_prefs (user_id, start_date, custom_title, target_days, updated_at)
       VALUES ($1, $2::date, $3, $4, now())
       ON CONFLICT (user_id) DO UPDATE SET
         start_date = EXCLUDED.start_date,
         custom_title = EXCLUDED.custom_title,
         target_days = EXCLUDED.target_days,
         updated_at = now()
       RETURNING start_date, custom_title, target_days, updated_at`,
      [userId, startDate, customTitle, rawTarget]
    );

    const saved = upsertRes.rows[0];
    clearCachePrefix('lb:');
    clearCachePrefix('faculty:');

    return res.json({
      preferences: {
        start_date: String(saved.start_date).slice(0, 10),
        custom_title: saved.custom_title || '',
        target_days: Number(saved.target_days),
        updated_at: new Date(saved.updated_at).toISOString(),
      },
    });
  } catch (err) {
    console.error('API /api/user-preferences failed:', err.message);
    return res.status(500).json({ error: 'Failed to save challenge customization.' });
  }
}
