import { db, auth } from 'hatchable';
import {
  createSession, hashSecret, isEmailInAdminAllowlist, normalizeEmail,
  normalizeRollNo, normalizeUsername, publicUser, requireVerifiedEmail,
} from '../../lib/auth.js';
import { enforceRateLimit } from '../../lib/rate-limit.js';

export const access = 'user';
export const methods = ['POST'];

export default async function (req, res) {
  try {
    res.setHeader('Cache-Control', 'no-store');
    const allowed = await enforceRateLimit(db, req, res, { scope: 'register', max: 10, windowSeconds: 300, identity: (req.body && (req.body.email || req.body.username)) || 'anonymous', globalMax: 100 });
    if (!allowed) return;
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const name = typeof body.name === 'string' ? body.name.trim().slice(0, 60) : '';
    const email = normalizeEmail(body.email);
    const requestedUsername = normalizeUsername(body.username);
    const rollNo = normalizeRollNo(body.roll_no);
    const organization = typeof body.organization === 'string' ? body.organization.trim().slice(0, 120) : null;
    const password = typeof body.password === 'string' ? body.password : '';
    const confirmPassword = typeof body.confirm_password === 'string' ? body.confirm_password : '';

    if (!name) return res.status(400).json({ error: 'Full name is required.' });
    if (!email) return res.status(400).json({ error: 'A valid email address is required.' });
    const signedInUser = await auth.getUser(req);
    const verified = await requireVerifiedEmail(req, email, signedInUser);
    if (!verified.ok) return res.status(verified.status).json({ error: verified.error });
    if (requestedUsername && (requestedUsername.length < 2 || requestedUsername.length > 32)) {
      return res.status(400).json({ error: 'Username must be 2–32 characters (letters, numbers, _, ., or -).' });
    }
    if (password.length < 8 || password.length > 128) return res.status(400).json({ error: 'Password must be at least 8 characters.' });
    if (confirmPassword !== password) return res.status(400).json({ error: 'Passwords do not match.' });

    const dupEmail = await db.query('SELECT id FROM tracker_users WHERE LOWER(email) = $1', [email]);
    if (dupEmail.rows && dupEmail.rows.length) return res.status(409).json({ error: 'An account with this email already exists.' });

    let username = requestedUsername;
    if (username) {
      const dup = await db.query('SELECT id FROM tracker_users WHERE username = $1', [username]);
      if (dup.rows && dup.rows.length) return res.status(409).json({ error: `Username "@${username}" is already taken.` });
    } else {
      const base = normalizeUsername(name).slice(0, 20) || 'member';
      username = base;
      let suffix = 1;
      while (true) {
        const exists = await db.query('SELECT id FROM tracker_users WHERE username = $1', [username]);
        if (!exists.rows || !exists.rows.length) break;
        username = `${base.slice(0, 25)}${suffix++}`;
      }
    }

    if (rollNo) {
      const dupRoll = await db.query('SELECT id FROM tracker_users WHERE UPPER(roll_no) = UPPER($1)', [rollNo]);
      if (dupRoll.rows && dupRoll.rows.length) return res.status(409).json({ error: `Organization / Student ID "${rollNo}" is already registered.` });
    }

    const passwordHash = await hashSecret(password);
    const role = await isEmailInAdminAllowlist(db, email) ? 'faculty' : 'student';
    const inserted = await db.query(
      `INSERT INTO tracker_users (name, username, email, roll_no, organization, role, password_hash, primary_category, email_verified_at, last_active_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, NULL, now(), now())
       RETURNING id, name, username, email, roll_no, role, primary_category, last_active_at, created_at`,
      [name, username, email, rollNo, organization, role, passwordHash]
    );
    const userRow = inserted.rows[0];
    await createSession(db, res, userRow.id);
    return res.status(201).json({ user: publicUser(userRow) });
  } catch (err) {
    if (err && err.code === '23505') return res.status(409).json({ error: 'An account with that email, username, or Organization / Student ID already exists.' });
    console.error('POST /api/session/register failed:', err.message);
    return res.status(500).json({ error: 'Registration failed.' });
  }
}
