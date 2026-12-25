import { db } from 'hatchable';
import { requireSession } from '../lib/auth.js';

export const access = 'user';
export const methods = ['GET'];

export default async function (req, res) {
  try {
    res.setHeader('Cache-Control', 'no-store');
    const auth = await requireSession(db, req);
    if (!auth.ok) return res.status(auth.status).json({ error: auth.error });
    const challengeId = Number(req.query?.challenge_id);
    if (!Number.isInteger(challengeId) || challengeId < 1) return res.status(400).json({ error: 'A valid challenge_id is required.' });
    const owned = await db.query('SELECT id FROM user_challenges WHERE id = $1 AND user_id = $2', [challengeId, Number(auth.user.id)]);
    if (!owned.rows?.length) return res.status(404).json({ error: 'Challenge not found.' });
    const result = await db.query(
      'SELECT attempt_number, started_at, ended_at, completed_days, longest_streak, status FROM challenge_attempts WHERE challenge_id = $1 ORDER BY attempt_number DESC',
      [challengeId]
    );
    return res.json({ attempts: (result.rows || []).map(row => ({
      attempt_number: Number(row.attempt_number),
      started_at: String(row.started_at).slice(0, 10),
      ended_at: row.ended_at ? String(row.ended_at).slice(0, 10) : null,
      completed_days: Number(row.completed_days || 0),
      longest_streak: Number(row.longest_streak || 0),
      status: row.status
    })) });
  } catch (err) {
    console.error('GET /api/challenge-history failed:', err.message);
    return res.status(500).json({ error: 'Could not load challenge history.' });
  }
}
