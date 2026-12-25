import { db } from 'hatchable';
import {
  TOTAL_DAYS,
  buildFullDaysList,
  clampTargetDays,
  computeStats,
} from '../lib/stats.js';
import { publicUser, requireSession, requireSuperAdminSession } from '../lib/auth.js';

export const access = 'user';
export const methods = ['GET'];

export default async function (req, res) {
  try {
    res.setHeader('Cache-Control', 'no-store');
    const auth = await requireSession(db, req);
    if (!auth.ok) {
      return res.status(auth.status).json({ error: auth.error });
    }
    const actor = auth.user;

    let targetRow = actor;
    const rawId = req.query && req.query.userId ? Number(req.query.userId) : null;
    if (rawId && Number.isInteger(rawId) && rawId > 0 && rawId !== Number(actor.id)) {
      // Cross-account progress is private. Until tenant memberships are implemented,
      // only the designated Super Admin may inspect another user's detailed logs.
      const elevated = await requireSuperAdminSession(db, req);
      if (!elevated.ok) return res.status(elevated.status).json({ error: elevated.error });
      const targetRes = await db.query(
        'SELECT id, name, username, email, roll_no, role, last_active_at, created_at FROM tracker_users WHERE id = $1',
        [rawId]
      );
      const found = targetRes.rows && targetRes.rows[0];
      if (!found) {
        return res.status(404).json({ error: 'User not found.' });
      }
      // Detailed daily logs and notes are private to the owner and admins.
      if (actor.role !== 'faculty') {
        return res.status(403).json({ error: 'Other users’ detailed progress is private.' });
      }
      targetRow = found;
    }

    const targetId = Number(targetRow.id);
    const readOnly = targetId !== Number(actor.id);

    const [daysRes, settingsRes, prefRes] = await Promise.all([
      db.query(
        'SELECT day_number, problem_name, topic_tag, subtopic, learning_type, tags, status, notes, solved_date, updated_at FROM dsa_days WHERE user_id = $1 ORDER BY day_number ASC',
        [targetId]
      ),
      db.query(
        'SELECT challenge_title, subtitle, start_date, daily_goal FROM challenge_settings WHERE id = 1'
      ),
      db.query(
        'SELECT start_date, custom_title, target_days, updated_at FROM user_challenge_prefs WHERE user_id = $1 LIMIT 1',
        [targetId]
      ),
    ]);

    const settingsRow = (settingsRes.rows && settingsRes.rows[0]) || null;
    const settings = settingsRow
      ? {
          challenge_title: settingsRow.challenge_title,
          subtitle: settingsRow.subtitle,
          start_date: settingsRow.start_date
            ? String(settingsRow.start_date).slice(0, 10)
            : '2026-12-19',
          daily_goal: settingsRow.daily_goal || '1 problem / day',
        }
      : {
          challenge_title: '111-Day DSA in C Tracker',
          subtitle: 'ALTA Fundamentals 111 · Pre-APEX · C Language',
          start_date: '2026-12-19',
          daily_goal: '1 problem / day',
        };

    const prefRow = (prefRes.rows && prefRes.rows[0]) || null;
    const userPrefs = {
      start_date:
        prefRow && prefRow.start_date
          ? String(prefRow.start_date).slice(0, 10)
          : settings.start_date,
      custom_title: prefRow && prefRow.custom_title ? prefRow.custom_title : '',
      target_days: prefRow ? clampTargetDays(prefRow.target_days) : TOTAL_DAYS,
    };

    const days = buildFullDaysList(daysRes.rows || [], userPrefs.target_days);
    const stats = computeStats(days, userPrefs.target_days);

    // Hide email from other students in read-only mode
    const userPayload = publicUser(targetRow);
    if (readOnly && actor.role !== 'faculty') {
      delete userPayload.email;
    }

    return res.json({
      user: userPayload,
      readOnly,
      days,
      stats,
      settings,
      userPrefs,
    });
  } catch (err) {
    console.error('GET /api/days failed:', err.message);
    return res.status(500).json({ error: 'Failed to load challenge days.' });
  }
}
