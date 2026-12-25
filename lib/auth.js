import { auth } from 'hatchable';

const PBKDF2_ITERATIONS = 600000;
const LEGACY_PBKDF2_ITERATIONS = 100000;
export const SESSION_COOKIE_NAME = 'dsa_session';
export const SESSION_TTL_DAYS = 14;

function toHex(bytes) {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function fromHex(hex) {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

export function normalizeUsername(raw) {
  if (!raw || typeof raw !== 'string') return '';
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_.-]/g, '');
}

export function normalizeEmail(raw) {
  if (!raw || typeof raw !== 'string') return '';
  const cleaned = raw.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) return '';
  return cleaned.slice(0, 160);
}

export function normalizeRollNo(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const cleaned = raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9/_.-]/g, '');
  return cleaned.length > 0 ? cleaned.slice(0, 32) : null;
}

export function publicUser(row) {
  if (!row) return null;
  return {
    id: Number(row.id),
    name: row.name,
    username: row.username,
    email: row.email || null,
    roll_no: row.roll_no || null,
    role: row.role === 'faculty' ? 'faculty' : 'student',
    primary_category: row.primary_category || null,
    last_active_at: row.last_active_at
      ? new Date(row.last_active_at).toISOString()
      : null,
    created_at: row.created_at ? new Date(row.created_at).toISOString() : null,
  };
}

export async function hashSecret(secret) {
  const clean = String(secret || '');
  if (!clean) return null;
  const encoder = new TextEncoder();
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(clean),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derived = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    key,
    256
  );
  return 'pbkdf2-sha256$' + PBKDF2_ITERATIONS + '$' + toHex(salt) + '$' + toHex(new Uint8Array(derived));
}

export async function verifySecret(secret, storedHash) {
  if (!storedHash || !secret) return false;
  const rawHash = String(storedHash);
  let iterations = LEGACY_PBKDF2_ITERATIONS;
  let saltHex = '';
  let expectedHex = '';
  if (rawHash.startsWith('pbkdf2-sha256$')) {
    const parts = rawHash.split('$');
    if (parts.length !== 4) return false;
    iterations = Number(parts[1]);
    saltHex = parts[2];
    expectedHex = parts[3];
    if (!Number.isInteger(iterations) || iterations < LEGACY_PBKDF2_ITERATIONS || iterations > 1000000) return false;
  } else {
    const parts = rawHash.split(':');
    if (parts.length !== 2) return false;
    saltHex = parts[0];
    expectedHex = parts[1];
  }
  if (!/^[0-9a-f]{32}$/i.test(saltHex) || !/^[0-9a-f]{64}$/i.test(expectedHex)) return false;

  const encoder = new TextEncoder();
  const salt = fromHex(saltHex);
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(String(secret)),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derived = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    key,
    256
  );
  const actualHex = toHex(new Uint8Array(derived));
  if (actualHex.length !== expectedHex.length) return false;
  let diff = 0;
  for (let i = 0; i < actualHex.length; i++) {
    diff |= actualHex.charCodeAt(i) ^ expectedHex.charCodeAt(i);
  }
  return diff === 0;
}

export function needsPasswordRehash(storedHash) {
  return !String(storedHash || '').startsWith('pbkdf2-sha256$' + PBKDF2_ITERATIONS + '$');
}

// Keep aliases for backwards compatibility with any imports
export const hashPin = hashSecret;
export const verifyPin = verifySecret;

export async function sha256Hex(str) {
  const bytes = new TextEncoder().encode(str);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return toHex(new Uint8Array(digest));
}

export function generateSessionToken() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return toHex(bytes);
}

export function parseCookieHeader(cookieHeader) {
  const cookies = {};
  if (!cookieHeader || typeof cookieHeader !== 'string') return cookies;
  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    const val = pair.slice(idx + 1).trim();
    try {
      cookies[key] = decodeURIComponent(val);
    } catch (_) {
      // Ignore malformed percent-encoding safely; session lookup will fail closed.
      cookies[key] = val;
    }
  }
  return cookies;
}

export function buildSessionCookie(token, maxAgeSeconds = SESSION_TTL_DAYS * 86400) {
  return `${SESSION_COOKIE_NAME}=${encodeURIComponent(
    token
  )}; Path=/; HttpOnly; SameSite=Lax; Secure; Max-Age=${maxAgeSeconds}`;
}

export function buildClearSessionCookie() {
  return `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Secure; Max-Age=0`;
}

export async function createSession(db, res, userId) {
  const token = generateSessionToken();
  const tokenHash = await sha256Hex(token);
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 86400 * 1000);
  await db.query(
    'INSERT INTO tracker_sessions (user_id, token_hash, expires_at) VALUES ($1, $2, $3)',
    [Number(userId), tokenHash, expiresAt.toISOString()]
  );
  res.setHeader('Set-Cookie', buildSessionCookie(token));
  return token;
}

export async function destroySession(db, req, res) {
  const cookies = parseCookieHeader(req.headers && req.headers.cookie);
  const token = cookies[SESSION_COOKIE_NAME];
  if (token) {
    const tokenHash = await sha256Hex(token);
    await db.query('DELETE FROM tracker_sessions WHERE token_hash = $1', [
      tokenHash,
    ]);
  }
  res.setHeader('Set-Cookie', buildClearSessionCookie());
}

export async function getSessionUser(db, req) {
  const cookies = parseCookieHeader(req.headers && req.headers.cookie);
  const token = cookies[SESSION_COOKIE_NAME];
  if (!token) return null;
  const tokenHash = await sha256Hex(token);
  const result = await db.query(
    `SELECT u.id, u.name, u.username, u.email, u.roll_no, u.role, u.primary_category, u.email_verified_at, u.last_active_at, u.created_at
     FROM tracker_sessions s
     JOIN tracker_users u ON u.id = s.user_id
     WHERE s.token_hash = $1 AND s.expires_at > now()
     LIMIT 1`,
    [tokenHash]
  );
  const row = result.rows && result.rows[0];
  if (!row) return null;
  return row;
}

function isSameOriginMutation(req) {
  const method = String(req?.method || 'GET').toUpperCase();
  if (['GET', 'HEAD', 'OPTIONS'].includes(method)) return true;
  const headers = req.headers || {};
  if (String(headers['sec-fetch-site'] || '').toLowerCase() === 'cross-site') return false;
  const candidate = headers.origin || headers.referer;
  if (!candidate) return String(headers['sec-fetch-site'] || '').toLowerCase() === 'same-origin'; // Browser mutations must carry same-origin metadata.
  try {
    const supplied = new URL(candidate);
    const requestHost = String(headers.host || headers['x-forwarded-host'] || '').toLowerCase();
    return supplied.protocol === 'https:' && requestHost !== '' && supplied.host.toLowerCase() === requestHost;
  } catch (_) {
    return false;
  }
}

export async function getVerifiedAppUser(req) {
  try {
    // On access='user' routes the platform supplies this signed identity.
    // Keep auth.getUser as a safe fallback for supported public mixed-mode routes.
    return req && req.user ? req.user : await auth.getUser(req);
  } catch (_) {
    return null;
  }
}

export async function requireVerifiedEmail(req, expectedEmail, signedInUser = null) {
  if (!isSameOriginMutation(req)) {
    return { ok: false, status: 403, error: 'Cross-origin request blocked.' };
  }
  const user = signedInUser || await getVerifiedAppUser(req);
  const verifiedEmail = normalizeEmail(user && user.email);
  const expected = normalizeEmail(expectedEmail);
  if (!verifiedEmail || !expected || verifiedEmail !== expected) {
    return { ok: false, status: 403, error: 'Verify ownership of this email address with the one-time code before continuing.' };
  }
  return { ok: true, email: verifiedEmail, user };
}

export async function requireSession(db, req) {
  if (!isSameOriginMutation(req)) {
    return { ok: false, status: 403, error: 'Cross-origin request blocked.' };
  }
  const user = await getSessionUser(db, req);
  if (!user) {
    return { ok: false, status: 401, error: 'Authentication required. Please sign in.' };
  }
  if (!user.email_verified_at) {
    return { ok: false, status: 403, error: 'Email ownership verification is required. Please sign in again and verify your email.' };
  }
  const faculty = await isEmailInAdminAllowlist(db, user.email);
  return { ok: true, user: { ...user, role: faculty ? 'faculty' : 'student' } };
}

export async function requireFacultySession(db, req) {
  // Until organization membership and tenant-scoped faculty queries exist,
  // fail closed: global student-management routes are Super Admin only.
  // This prevents an allowlisted faculty account from seeing/managing every tenant.
  return requireSuperAdminSession(db, req);
}

export async function requireSuperAdminSession(db, req) {
  const check = await requireSession(db, req);
  if (!check.ok) return check;
  const result = await db.query(
    "SELECT email FROM admin_emails WHERE LOWER(email) = $1 AND access_level = 'super_admin' LIMIT 1",
    [normalizeEmail(check.user.email)]
  );
  if (!result.rows?.length) {
    return { ok: false, status: 403, error: 'Super Admin permission required.' };
  }
  return check;
}

export async function isEmailInAdminAllowlist(db, email) {
  const clean = normalizeEmail(email);
  if (!clean) return false;
  const res = await db.query(
    'SELECT email FROM admin_emails WHERE LOWER(email) = $1 LIMIT 1',
    [clean]
  );
  return Boolean(res.rows && res.rows.length > 0);
}
