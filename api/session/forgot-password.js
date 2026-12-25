import { db, email } from 'hatchable';
import {
  generateSessionToken,
  normalizeEmail,
  sha256Hex,
} from '../../lib/auth.js';
import { enforceRateLimit } from '../../lib/rate-limit.js';

export const access = 'public';
export const methods = ['POST'];

const RESET_TTL_MINUTES = 20;

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getBaseUrl(req) {
  return 'https://111-day-dsa-in-c.hatchable.site'; // Canonical origin; never trust request headers for reset destinations.
  const origin = req.headers && req.headers.origin;
  if (origin && /^https?:\/\//i.test(origin)) {
    return origin.replace(/\/+$/, '');
  }
  const proto = (req.headers && req.headers['x-forwarded-proto']) || 'https';
  const host =
    (req.headers && (req.headers['x-forwarded-host'] || req.headers.host)) ||
    '111-day-dsa-in-c.hatchable.site';
  return `${proto}://${host}`.replace(/\/+$/, '');
}

const GENERIC_MESSAGE =
  'If an account matches that email address, a password reset link has been sent (valid for 20 minutes).';

export default async function (req, res) {
  try {
    res.setHeader('Cache-Control', 'no-store');
    const allowed = await enforceRateLimit(db, req, res, {
      scope: 'forgot-password',
      max: 5,
      windowSeconds: 300,
      identity: (req.body && req.body.email) || 'anonymous',
      globalMax: 100,
    });
    if (!allowed) return;

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const targetEmail = normalizeEmail(body.email);

    if (!targetEmail) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }

    const userRes = await db.query(
      'SELECT id, name, email FROM tracker_users WHERE LOWER(email) = $1 LIMIT 1',
      [targetEmail]
    );
    const user = userRes.rows && userRes.rows[0];

    if (user && user.email) {
      const token = generateSessionToken();
      const tokenHash = await sha256Hex(token);
      const expiresAt = new Date(Date.now() + RESET_TTL_MINUTES * 60 * 1000);

      // Invalidate any prior unused reset tokens for this user
      await db.query(
        'UPDATE password_resets SET used_at = now() WHERE user_id = $1 AND used_at IS NULL',
        [Number(user.id)]
      );

      await db.query(
        `INSERT INTO password_resets (user_id, token_hash, expires_at, issued_by)
         VALUES ($1, $2, $3, 'self')`,
        [Number(user.id), tokenHash, expiresAt.toISOString()]
      );

      const resetUrl = `${getBaseUrl(req)}/?reset_token=${encodeURIComponent(token)}`;
      const safeName = escapeHtml(user.name || 'there');
      const safeUrl = escapeHtml(resetUrl);

      try {
        await email.send({
          to: user.email,
          subject: 'Reset your 111-Day DSA in C Tracker password',
          html: `
            <p>Hi ${safeName},</p>
            <p>We received a request to reset your password for the <strong>111-Day DSA in C Tracker</strong>.</p>
            <p><a href="${safeUrl}">Reset your password</a></p>
            <p>This single-use link expires in ${RESET_TTL_MINUTES} minutes. If you didn't request this, you can safely ignore this email.</p>
          `,
          text: `Hi ${user.name || 'there'},\n\nWe received a request to reset your password for the 111-Day DSA in C Tracker.\n\nOpen this link to set a new password (valid for ${RESET_TTL_MINUTES} minutes):\n${resetUrl}\n\nIf you didn't request this, you can safely ignore this email.`,
        });
      } catch (mailErr) {
        // A reset capability that was not delivered must not remain usable.
        await db.query(
          'UPDATE password_resets SET used_at = now() WHERE token_hash = $1 AND used_at IS NULL',
          [tokenHash]
        );
        // Do not leak email existence or free-tier allowlist errors to anonymous callers.
        console.warn(
          'Password reset email skipped/failed:',
          mailErr && mailErr.message ? mailErr.message : 'unknown'
        );
      }
    }

    return res.status(200).json({ ok: true, message: GENERIC_MESSAGE });
  } catch (err) {
    console.error('API /api/session/forgot-password failed:', err.message);
    return res.status(500).json({ error: 'Could not process reset request.' });
  }
}
