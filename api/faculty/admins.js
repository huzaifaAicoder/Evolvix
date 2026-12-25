import { db } from 'hatchable';
import { normalizeEmail, requireFacultySession, requireSuperAdminSession } from '../../lib/auth.js';
import { enforceRateLimit } from '../../lib/rate-limit.js';

export const access = 'user';
export const methods = ['GET', 'POST', 'DELETE'];

export default async function (req, res) {
  try {
    const auth = await requireFacultySession(db, req);
    if (!auth.ok) {
      return res.status(auth.status).json({ error: auth.error });
    }
    const allowed = await enforceRateLimit(db, req, res, {
      scope: 'faculty-admins', max: 30, windowSeconds: 60,
      identity: `super-admin:${Number(auth.user.id)}`, globalMax: 300,
    });
    if (!allowed) return;

    if (req.method === 'GET') {
      const result = await db.query(
        'SELECT email, added_by, created_at FROM admin_emails ORDER BY created_at ASC'
      );
      return res.json({
        admins: (result.rows || []).map((r) => ({
          email: r.email,
          added_by: r.added_by,
          created_at: r.created_at ? new Date(r.created_at).toISOString() : null,
        })),
      });
    }

    if (req.method === 'POST') {
      const superAdmin = await requireSuperAdminSession(db, req);
      if (!superAdmin.ok) return res.status(superAdmin.status).json({ error: superAdmin.error });
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const email = normalizeEmail(body.email);
      if (!email) {
        return res.status(400).json({ error: 'Please enter a valid email address.' });
      }

      const existing = await db.query(
        'SELECT access_level FROM admin_emails WHERE LOWER(email) = $1 LIMIT 1',
        [email]
      );
      if (existing.rows?.length) {
        return res.status(409).json({ error: 'This email is already on the Faculty / Admin allowlist.' });
      }

      // The allowlist only grants a pending Faculty role. The account receives
      // that role after the mailbox owner completes Hatchable's email-code
      // verification and signs into the matching app account.
      await db.query(
        "INSERT INTO admin_emails (email, added_by, access_level) VALUES ($1, $2, 'faculty')",
        [email, auth.user.email || auth.user.username]
      );

      const listRes = await db.query(
        'SELECT email, added_by, created_at FROM admin_emails ORDER BY created_at ASC'
      );
      return res.status(201).json({
        admins: (listRes.rows || []).map((r) => ({
          email: r.email,
          added_by: r.added_by,
          created_at: r.created_at ? new Date(r.created_at).toISOString() : null,
        })),
      });
    }

    // DELETE — only the designated Super Admin may change the faculty allowlist.
    const superAdmin = await requireSuperAdminSession(db, req);
    if (!superAdmin.ok) return res.status(superAdmin.status).json({ error: superAdmin.error });
    const email = normalizeEmail(
      (req.body && req.body.email) || (req.query && req.query.email) || ''
    );
    if (!email) {
      return res.status(400).json({ error: 'Valid email is required.' });
    }
    if (auth.user.email && email === auth.user.email.toLowerCase()) {
      return res
        .status(400)
        .json({ error: 'You cannot remove your own currently active admin email.' });
    }

    const targetAdmin = await db.query('SELECT access_level FROM admin_emails WHERE LOWER(email) = $1 LIMIT 1', [email]);
    if (targetAdmin.rows?.[0]?.access_level === 'super_admin') {
      return res.status(403).json({ error: 'The Super Admin account cannot be removed from this panel.' });
    }
    await db.query('DELETE FROM admin_emails WHERE LOWER(email) = $1', [email]);
    await db.query("UPDATE tracker_users SET role = 'student' WHERE LOWER(email) = $1", [email]);
    await db.query('DELETE FROM tracker_sessions WHERE user_id IN (SELECT id FROM tracker_users WHERE LOWER(email) = $1)', [email]);
    const listRes = await db.query(
      'SELECT email, added_by, created_at FROM admin_emails ORDER BY created_at ASC'
    );
    return res.json({
      admins: (listRes.rows || []).map((r) => ({
        email: r.email,
        added_by: r.added_by,
        created_at: r.created_at ? new Date(r.created_at).toISOString() : null,
      })),
    });
  } catch (err) {
    console.error('API /api/faculty/admins failed:', err.message);
    return res.status(500).json({ error: 'Failed to update admin emails.' });
  }
}
