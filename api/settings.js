import { db } from 'hatchable';
import { requireFacultySession, requireSession } from '../lib/auth.js';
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
    if (req.method === 'GET') {
      const auth = await requireSession(db, req);
      if (!auth.ok) return res.status(auth.status).json({ error: auth.error });

      const result = await db.query(
        'SELECT challenge_title, subtitle, start_date, daily_goal FROM challenge_settings WHERE id = 1'
      );
      const row = result.rows && result.rows[0];
      return res.json({
        settings: row
          ? {
              challenge_title: row.challenge_title,
              subtitle: row.subtitle,
              start_date: row.start_date
                ? String(row.start_date).slice(0, 10)
                : '2026-12-19',
              daily_goal: row.daily_goal || '1 problem / day',
            }
          : {
              challenge_title: '111-Day DSA in C Tracker',
              subtitle: 'ALTA Fundamentals 111 · Pre-APEX · C Language',
              start_date: '2026-12-19',
              daily_goal: '1 problem / day',
            },
      });
    }

    // PUT: Faculty/Admin only
    const auth = await requireFacultySession(db, req);
    if (!auth.ok) return res.status(auth.status).json({ error: auth.error });
    const allowed = await enforceRateLimit(db, req, res, {
      scope: 'settings-write', max: 10, windowSeconds: 300,
      identity: `super-admin:${Number(auth.user.id)}`, globalMax: 100,
    });
    if (!allowed) return;

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const title =
      typeof body.challenge_title === 'string' && body.challenge_title.trim()
        ? body.challenge_title.trim().slice(0, 100)
        : '111-Day DSA in C Tracker';
    const subtitle =
      typeof body.subtitle === 'string'
        ? body.subtitle.trim().slice(0, 140)
        : 'ALTA Fundamentals 111 · Pre-APEX · C Language';
    const startDate = sanitizeDate(body.start_date) || '2026-12-19';
    const dailyGoal =
      typeof body.daily_goal === 'string' && body.daily_goal.trim()
        ? body.daily_goal.trim().slice(0, 60)
        : '1 problem / day';

    const result = await db.query(
      `INSERT INTO challenge_settings (id, challenge_title, subtitle, start_date, daily_goal, updated_at)
       VALUES (1, $1, $2, $3, $4, now())
       ON CONFLICT (id) DO UPDATE SET
         challenge_title = EXCLUDED.challenge_title,
         subtitle = EXCLUDED.subtitle,
         start_date = EXCLUDED.start_date,
         daily_goal = EXCLUDED.daily_goal,
         updated_at = now()
       RETURNING challenge_title, subtitle, start_date, daily_goal`,
      [title, subtitle, startDate, dailyGoal]
    );
    const saved = result.rows[0];
    return res.json({
      settings: {
        challenge_title: saved.challenge_title,
        subtitle: saved.subtitle,
        start_date: String(saved.start_date).slice(0, 10),
        daily_goal: saved.daily_goal,
      },
    });
  } catch (err) {
    console.error('API /api/settings failed:', err.message);
    return res.status(500).json({ error: 'Failed to save settings.' });
  }
}
