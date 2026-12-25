import { db, auth } from 'hatchable';
import {
  createSession,
  hashSecret,
  isEmailInAdminAllowlist,
  normalizeEmail,
  needsPasswordRehash,
  publicUser,
  requireVerifiedEmail,
  verifySecret,
} from '../../lib/auth.js';
import { enforceRateLimit } from '../../lib/rate-limit.js';

export const access = 'user';
export const methods = ['POST'];

export default async function (req, res) {
  try {
    res.setHeader('Cache-Control', 'no-store');
    const allowed = await enforceRateLimit(db, req, res, {
      scope: 'login',
      max: 10,
      windowSeconds: 300,
      identity: (req.body && req.body.email) || 'anonymous',
      globalMax: 300,
    });
    if (!allowed) return;

    const body = req.body && typeof req.body === 'object' ? req.body : {};

    // Legacy accounts without a verified email cannot be claimed by username alone.
    // Their records remain intact; recovery requires an independently verified process.
    if (body.mode === 'claim') {
      return res.status(410).json({ error: 'Username-only account claiming is disabled for security. Use verified email recovery or contact the platform owner.' });
    }

    // A password alone is not proof of mailbox ownership. Require Hatchable's
    // signed end-user session created only after its emailed one-time code.
    const email = normalizeEmail(body.email);
    const password = typeof body.password === 'string' ? body.password : '';
    if (!email || !password) {
      return res
        .status(400)
        .json({ error: 'Valid email and password are required.' });
    }
    const signedInUser = await auth.getUser(req);
    const verified = await requireVerifiedEmail(req, email, signedInUser);
    if (!verified.ok) return res.status(verified.status).json({ error: verified.error });

    const result = await db.query(
      'SELECT id, name, username, email, roll_no, role, primary_category, password_hash, last_active_at, created_at FROM tracker_users WHERE LOWER(email) = $1',
      [email]
    );
    const row = result.rows && result.rows[0];
    if (!row || !row.password_hash) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const valid = await verifySecret(password, row.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    // Upgrade legacy password hashes only after the user proves the password.
    if (needsPasswordRehash(row.password_hash)) {
      const upgradedHash = await hashSecret(password);
      await db.query(
        'UPDATE tracker_users SET password_hash = $1 WHERE id = $2 AND password_hash = $3',
        [upgradedHash, Number(row.id), row.password_hash]
      );
    }

    // Only a verified mailbox that the Super Admin explicitly allowlisted
    // receives Faculty privileges. User-editable role values are ignored.
    const effectiveRole = await isEmailInAdminAllowlist(db, email) ? 'faculty' : 'student';

    const touched = await db.query(
      `UPDATE tracker_users SET role = $1, email_verified_at = COALESCE(email_verified_at, now()), last_active_at = now() WHERE id = $2
       RETURNING id, name, username, email, roll_no, role, primary_category, last_active_at, created_at`,
      [effectiveRole, row.id]
    );
    const userRow = touched.rows[0];
    await createSession(db, res, userRow.id);

    return res.json({ user: publicUser(userRow) });
  } catch (err) {
    console.error('POST /api/session/login failed:', err.message);
    return res.status(500).json({ error: 'Sign-in failed.' });
  }
}
