import { db } from 'hatchable';
import { requireFacultySession } from '../../../lib/auth.js';
import { enforceRateLimit } from '../../../lib/rate-limit.js';

export const access = 'user';
export const methods = ['DELETE'];

export default async function (req, res) {
  try {
    const auth = await requireFacultySession(db, req);
    if (!auth.ok) {
      return res.status(auth.status).json({ error: auth.error });
    }

    const allowed = await enforceRateLimit(db, req, res, {
      scope: 'faculty-delete-student', max: 3, windowSeconds: 300,
      identity: `faculty:${auth.user.id}`, globalMax: 50,
    });
    if (!allowed) return;

    const targetId = Number(req.params.id);
    if (!targetId || !Number.isInteger(targetId) || targetId <= 0) {
      return res.status(400).json({ error: 'Invalid student ID.' });
    }

    if (targetId === Number(auth.user.id)) {
      return res
        .status(400)
        .json({ error: 'You cannot delete your own faculty account.' });
    }

    const existing = await db.query(
      'SELECT id, name, username, role FROM tracker_users WHERE id = $1',
      [targetId]
    );
    const target = existing.rows && existing.rows[0];
    if (!target) {
      return res.status(404).json({ error: 'Student not found.' });
    }
    if (target.role === 'faculty') {
      return res
        .status(403)
        .json({ error: 'Cannot remove another faculty account.' });
    }

    await db.query('DELETE FROM tracker_users WHERE id = $1', [targetId]);
    return res.json({
      deleted: {
        id: Number(target.id),
        name: target.name,
        username: target.username,
      },
    });
  } catch (err) {
    console.error('DELETE /api/faculty/students/[id] failed:', err.message);
    return res.status(500).json({ error: 'Failed to remove student.' });
  }
}
