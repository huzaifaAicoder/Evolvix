import { db } from 'hatchable';
import {
  buildClearSessionCookie,
  hashSecret,
  sha256Hex,
} from '../../lib/auth.js';
import { enforceRateLimit } from '../../lib/rate-limit.js';

export const access = 'public';
export const methods = ['POST'];

export default async function (req, res) {
  try {
    res.setHeader('Cache-Control', 'no-store');
    const allowed = await enforceRateLimit(db, req, res, {
      scope: 'reset-password',
      max: 10,
      windowSeconds: 300,
      identity: (req.body && req.body.token) || 'anonymous',
      globalMax: 200,
    });
    if (!allowed) return;

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const token = typeof body.token === 'string' ? body.token.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!token || token.length < 16) {
      return res.status(400).json({
        error: 'This reset link is invalid or has expired. Please request a new one.',
      });
    }
    if (password.length < 8 || password.length > 128) {
      return res
        .status(400)
        .json({ error: 'New password must be at least 8 characters.' });
    }

    const tokenHash = await sha256Hex(token);
    const passwordHash = await hashSecret(password);

    // Consume the reset token and update the account atomically. Concurrent reuse
    // cannot win twice, and all prior sessions are revoked in the same transaction.
    const resetResult = await db.query(
      `WITH consumed AS (
         UPDATE password_resets
            SET used_at = now()
          WHERE token_hash = $1 AND used_at IS NULL AND expires_at > now()
          RETURNING user_id
       ), updated_user AS (
         UPDATE tracker_users
            SET password_hash = $2, last_active_at = now()
          WHERE id = (SELECT user_id FROM consumed)
          RETURNING id
       ), invalidated_resets AS (
         UPDATE password_resets
            SET used_at = now()
          WHERE user_id IN (SELECT id FROM updated_user) AND used_at IS NULL
          RETURNING id
       ), invalidated_sessions AS (
         DELETE FROM tracker_sessions
          WHERE user_id IN (SELECT id FROM updated_user)
          RETURNING id
       )
       SELECT id FROM updated_user`,
      [tokenHash, passwordHash]
    );

    if (!resetResult.rows?.length) {
      return res.status(400).json({
        error: 'This reset link is invalid or has expired. Please request a new one.',
      });
    }

    res.setHeader('Set-Cookie', buildClearSessionCookie());
    return res.status(200).json({
      ok: true,
      message:
        'Password updated and all previous sessions signed out. Please sign in with your new password.',
    });
  } catch (err) {
    console.error('API /api/session/reset-password failed:', err.message);
    return res.status(500).json({ error: 'Could not reset password.' });
  }
}
