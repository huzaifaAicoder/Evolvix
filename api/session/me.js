import { db } from 'hatchable';
import { requireSession, publicUser } from '../../lib/auth.js';

export const access = 'user';
export const methods = ['GET'];

export default async function (req, res) {
  try {
    res.setHeader('Cache-Control', 'no-store');
    const auth = await requireSession(db, req);
    if (!auth.ok) return res.status(auth.status).json({ error: auth.error });
    return res.json({ user: publicUser(auth.user) });
  } catch (err) {
    console.error('GET /api/session/me failed:', err.message);
    return res.status(500).json({ error: 'Session check failed.' });
  }
}
