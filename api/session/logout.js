import { db } from 'hatchable';
import { destroySession, requireSession } from '../../lib/auth.js';

export const access = 'user';
export const methods = ['POST'];

export default async function (req, res) {
  try {
    const auth = await requireSession(db, req);
    // Preserve logout for expired sessions, but reject cross-origin mutations.
    if (!auth.ok && auth.status === 403) {
      return res.status(403).json({ error: auth.error });
    }
    await destroySession(db, req, res);
    return res.json({ ok: true });
  } catch (err) {
    console.error('POST /api/session/logout failed:', err.message);
    return res.status(500).json({ error: 'Logout failed.' });
  }
}
