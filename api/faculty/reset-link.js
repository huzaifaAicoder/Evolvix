import { db, email } from 'hatchable';
import { enforceRateLimit } from '../../lib/rate-limit.js';
import {
  generateSessionToken,
  requireFacultySession,
  sha256Hex,
} from '../../lib/auth.js';

export const access = 'user';
export const methods = ['POST'];

const TEMP_RESET_TTL_MINUTES = 30;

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

export default async function (req, res) {
  try {
    res.setHeader('Cache-Control', 'no-store');
    const auth = await requireFacultySession(db, req);
    if (!auth.ok) {
      return res.status(auth.status).json({ error: auth.error });
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const targetId = Number(body.user_id || body.student_id);
    if (!Number.isInteger(targetId) || targetId <= 0) {
      return res.status(400).json({ error: 'Valid student user ID is required.' });
    }
    const allowed = await enforceRateLimit(db, req, res, {
      scope: 'faculty-reset-link', max: 5, windowSeconds: 300,
      identity: `faculty:${auth.user.id}:student:${targetId}`,
    });
    if (!allowed) return;

    const userRes = await db.query(
      'SELECT id, name, username, email, role FROM tracker_users WHERE id = $1 LIMIT 1',
      [targetId]
    );
    const student = userRes.rows && userRes.rows[0];
    if (!student) {
      return res.status(404).json({ error: 'Student account not found.' });
    }
    if (student.role !== 'student') {
      return res.status(403).json({
        error: 'Temp reset links can only be issued for student accounts.',
      });
    }
    if (!student.email) {
      return res.status(400).json({ error: 'This account has no verified email address for secure password recovery.' });
    }

    const token = generateSessionToken();
    const tokenHash = await sha256Hex(token);
    const expiresAt = new Date(Date.now() + TEMP_RESET_TTL_MINUTES * 60 * 1000);
    const issuedBy = auth.user.email || auth.user.username || 'faculty';

    await db.query(
      'UPDATE password_resets SET used_at = now() WHERE user_id = $1 AND used_at IS NULL',
      [targetId]
    );

    await db.query(
      `INSERT INTO password_resets (user_id, token_hash, expires_at, issued_by)
       VALUES ($1, $2, $3, $4)`,
      [targetId, tokenHash, expiresAt.toISOString(), issuedBy]
    );

    const resetUrl = `${getBaseUrl(req)}/?reset_token=${encodeURIComponent(token)}`;
    let emailSent = false;

    if (student.email) {
      const safeName = escapeHtml(student.name || 'Student');
      const safeUrl = escapeHtml(resetUrl);
      try {
        await email.send({
          to: student.email,
          subject: 'Password reset link — 111-Day DSA in C Tracker',
          html: `
            <p>Hi ${safeName},</p>
            <p>Your faculty administrator issued a temporary password reset link for your <strong>111-Day DSA in C Tracker</strong> account.</p>
            <p><a href="${safeUrl}">Set a new password</a></p>
            <p>This single-use link expires in ${TEMP_RESET_TTL_MINUTES} minutes and will sign out any previous sessions once used.</p>
          `,
          text: `Hi ${student.name || 'Student'},\n\nYour faculty administrator issued a temporary password reset link for your 111-Day DSA in C Tracker account.\n\nOpen this link to set a new password (expires in ${TEMP_RESET_TTL_MINUTES} minutes):\n${resetUrl}\n`,
        });
        emailSent = true;
      } catch (mailErr) {
        console.warn(
          'Faculty reset email skipped/failed:',
          mailErr && mailErr.message ? mailErr.message : 'unknown'
        );
      }
    }

    if (!emailSent) {
      // Do not leave an undelivered password-reset capability active.
      await db.query(
        'UPDATE password_resets SET used_at = now() WHERE token_hash = $1 AND used_at IS NULL',
        [tokenHash]
      );
      return res.status(503).json({ error: 'The reset email could not be delivered. No active reset link was created; try again later.' });
    }

    return res.status(200).json({
      ok: true,
      resetUrl,
      expiresAt: expiresAt.toISOString(),
      expiresInMinutes: TEMP_RESET_TTL_MINUTES,
      emailSent,
      student: {
        id: Number(student.id),
        name: student.name,
        username: student.username,
        email: student.email || null,
      },
    });
  } catch (err) {
    console.error('API /api/faculty/reset-link failed:', err.message);
    return res.status(500).json({ error: 'Could not generate reset link.' });
  }
}
