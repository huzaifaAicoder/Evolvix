import { db } from 'hatchable';
import { TOTAL_DAYS, buildFullDaysList, computeStats } from '../../lib/stats.js';
import {
  hashSecret,
  normalizeEmail,
  normalizeRollNo,
  normalizeUsername,
  publicUser,
  requireFacultySession,
} from '../../lib/auth.js';
import { clearCachePrefix, getCache, setCache } from '../../lib/cache.js';
import { enforceRateLimit } from '../../lib/rate-limit.js';

export const access = 'user';
export const methods = ['GET', 'POST'];

const CACHE_TTL_MS = 10000;
const DEFAULT_LIMIT = 25;
const MAX_LIMIT = 100;

function computeExpectedDays(startDateStr) {
  if (!startDateStr) return 1;
  const parts = String(startDateStr).slice(0, 10).split('-').map(Number);
  if (parts.length !== 3) return 1;
  const startUtc = Date.UTC(parts[0], parts[1] - 1, parts[2]);
  const now = new Date();
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const diffDays = Math.floor((todayUtc - startUtc) / (1000 * 60 * 60 * 24)) + 1;
  return Math.max(1, Math.min(TOTAL_DAYS, diffDays));
}

function parseParams(query) {
  const qObj = query && typeof query === 'object' ? query : {};
  const rawPage = Number(qObj.page);
  const rawLimit = Number(qObj.limit);
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
  const limit =
    Number.isFinite(rawLimit) && rawLimit >= 1
      ? Math.min(MAX_LIMIT, Math.floor(rawLimit))
      : DEFAULT_LIMIT;
  const search =
    typeof qObj.q === 'string' ? qObj.q.trim().slice(0, 80) : '';
  const filter =
    typeof qObj.filter === 'string' ? qObj.filter.trim() : 'All';
  return { page, limit, offset: (page - 1) * limit, search, filter };
}

export default async function (req, res) {
  try {
    const auth = await requireFacultySession(db, req);
    if (!auth.ok) {
      return res.status(auth.status).json({ error: auth.error });
    }

    if (req.method === 'GET') {
      const readAllowed = await enforceRateLimit(db, req, res, {
        scope: 'faculty-student-directory-read', max: 30, windowSeconds: 60,
        identity: `super-admin:${Number(auth.user.id)}`, globalMax: 300,
      });
      if (!readAllowed) return;
      const { page, limit, offset, search, filter } = parseParams(req.query);
      const cacheKey = `faculty:p${page}:l${limit}:f${filter}:q${search.toLowerCase()}`;
      const cached = getCache(cacheKey);
      if (cached) {
        res.setHeader('Cache-Control', 'private, no-store');
        res.setHeader('X-Cache', 'HIT');
        return res.json({ ...cached, cached: true });
      }

      const settingsRes = await db.query(
        'SELECT start_date FROM challenge_settings WHERE id = 1'
      );
      const startDate =
        settingsRes.rows && settingsRes.rows[0] && settingsRes.rows[0].start_date
          ? String(settingsRes.rows[0].start_date).slice(0, 10)
          : '2026-12-19';
      const expectedDays = computeExpectedDays(startDate);
      const behindThreshold = Math.max(1, expectedDays - 1);
      const threeDaysAgoIso = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();

      // Build SQL filter clause with ONLY referenced bind parameters (avoids PG 42P18)
      const params = [];
      const whereParts = ["u.role = 'student'"];

      if (search) {
        params.push(`%${search}%`);
        const idx = params.length;
        whereParts.push(
          `(u.name ILIKE $${idx} OR u.username ILIKE $${idx} OR COALESCE(u.roll_no, '') ILIKE $${idx} OR COALESCE(u.email, '') ILIKE $${idx})`
        );
      }

      let havingClause = '';
      if (filter === 'Inactive') {
        params.push(threeDaysAgoIso);
        const tsIdx = params.length;
        havingClause = `HAVING (u.last_active_at IS NULL OR u.last_active_at < $${tsIdx}::timestamp OR COUNT(d.day_number) FILTER (WHERE d.status IN ('Solved', 'Revised')) = 0)`;
      } else if (filter === 'Behind Schedule') {
        params.push(threeDaysAgoIso);
        const tsIdx = params.length;
        params.push(behindThreshold);
        const thIdx = params.length;
        havingClause = `HAVING NOT (u.last_active_at IS NULL OR u.last_active_at < $${tsIdx}::timestamp OR COUNT(d.day_number) FILTER (WHERE d.status IN ('Solved', 'Revised')) = 0) AND COUNT(d.day_number) FILTER (WHERE d.status IN ('Solved', 'Revised')) < $${thIdx}::int`;
      } else if (filter === 'Active') {
        params.push(threeDaysAgoIso);
        const tsIdx = params.length;
        params.push(behindThreshold);
        const thIdx = params.length;
        havingClause = `HAVING NOT (u.last_active_at IS NULL OR u.last_active_at < $${tsIdx}::timestamp OR COUNT(d.day_number) FILTER (WHERE d.status IN ('Solved', 'Revised')) = 0) AND COUNT(d.day_number) FILTER (WHERE d.status IN ('Solved', 'Revised')) >= $${thIdx}::int`;
      }

      // Compute KPI totals globally in SQL (fast indexed aggregate, returns 1 row)
      const kpiRes = await db.query(
        `WITH student_stats AS (
           SELECT u.id,
                  u.last_active_at,
                  COUNT(d.day_number) FILTER (WHERE d.status IN ('Solved', 'Revised'))::int AS completed
           FROM tracker_users u
           LEFT JOIN dsa_days d ON d.user_id = u.id
           WHERE u.role = 'student'
           GROUP BY u.id, u.last_active_at
         )
         SELECT COUNT(*)::int AS total,
                COUNT(*) FILTER (WHERE last_active_at IS NULL OR last_active_at < $1::timestamp OR completed = 0)::int AS inactive,
                COUNT(*) FILTER (WHERE NOT (last_active_at IS NULL OR last_active_at < $1::timestamp OR completed = 0) AND completed < $2)::int AS behind,
                COUNT(*) FILTER (WHERE NOT (last_active_at IS NULL OR last_active_at < $1::timestamp OR completed = 0) AND completed >= $2)::int AS active
         FROM student_stats`,
        [threeDaysAgoIso, behindThreshold]
      );
      const kpiRow = (kpiRes.rows && kpiRes.rows[0]) || {
        total: 0,
        active: 0,
        behind: 0,
        inactive: 0,
      };

      const whereSql = whereParts.join(' AND ');

      // Count matching filtered rows
      const countRes = await db.query(
        `SELECT COUNT(*)::int AS total FROM (
           SELECT u.id
           FROM tracker_users u
           LEFT JOIN dsa_days d ON d.user_id = u.id
           WHERE ${whereSql}
           GROUP BY u.id, u.last_active_at
           ${havingClause}
         ) sub`,
        params
      );
      const total = Number(
        (countRes.rows && countRes.rows[0] && countRes.rows[0].total) || 0
      );
      const totalPages = Math.max(1, Math.ceil(total / limit));

      // Fetch ONLY the requested page of students
      const pageParams = [...params, limit, offset];
      const limitIdx = pageParams.length - 1;
      const offsetIdx = pageParams.length;

      const usersRes = await db.query(
        `SELECT u.id, u.name, u.username, u.email, u.roll_no, u.role, u.primary_category, u.last_active_at, u.created_at
         FROM tracker_users u
         LEFT JOIN dsa_days d ON d.user_id = u.id
         WHERE ${whereSql}
         GROUP BY u.id, u.name, u.username, u.email, u.roll_no, u.role, u.primary_category, u.last_active_at, u.created_at
         ${havingClause}
         ORDER BY u.created_at ASC, u.id ASC
         LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
        pageParams
      );

      const pageUsers = usersRes.rows || [];
      const userIds = pageUsers.map((u) => Number(u.id));
      const threeDaysAgoMs = Date.now() - 3 * 24 * 60 * 60 * 1000;

      // Fetch dsa_days ONLY for the returned page's students (uses idx_dsa_days_user_day)
      const byUser = new Map();
      if (userIds.length > 0) {
        const daysRes = await db.query(
          `SELECT user_id, day_number, status
           FROM dsa_days
           WHERE user_id = ANY($1::bigint[])
           ORDER BY user_id ASC, day_number ASC`,
          [userIds]
        );
        for (const row of daysRes.rows || []) {
          const uid = Number(row.user_id);
          if (!byUser.has(uid)) byUser.set(uid, []);
          byUser.get(uid).push(row);
        }
      }

      const students = pageUsers.map((uRow) => {
        const user = publicUser(uRow);
        const userDays = buildFullDaysList(byUser.get(user.id) || []);
        const stats = computeStats(userDays);
        const lastActiveMs = user.last_active_at
          ? new Date(user.last_active_at).getTime()
          : 0;
        const isInactive =
          !lastActiveMs || lastActiveMs < threeDaysAgoMs || stats.completed === 0;
        const isBehind = stats.completed < behindThreshold;

        let activityStatus = 'Active';
        if (isInactive) activityStatus = 'Inactive';
        else if (isBehind) activityStatus = 'Behind Schedule';

        return {
          user,
          solved: stats.solved,
          revised: stats.revised,
          pending: stats.pending,
          completed: stats.completed,
          percent: stats.percent,
          currentStreak: stats.currentStreak,
          longestStreak: stats.longestStreak,
          activityStatus,
          isInactive,
          isBehind,
          expectedDays,
        };
      });

      const payload = {
        students,
        kpis: {
          total: Number(kpiRow.total || 0),
          active: Number(kpiRow.active || 0),
          behind: Number(kpiRow.behind || 0),
          inactive: Number(kpiRow.inactive || 0),
        },
        expectedDays,
        totalDays: TOTAL_DAYS,
        startDate,
        pagination: {
          page,
          limit,
          total,
          totalPages,
          hasNext: page < totalPages,
          hasPrev: page > 1,
        },
      };

      setCache(cacheKey, payload, CACHE_TTL_MS);
      res.setHeader('Cache-Control', 'private, no-store');
      res.setHeader('X-Cache', 'MISS');
      return res.json({ ...payload, cached: false });
    }

    // POST: add a new student account with a bounded creation rate.
    const allowed = await enforceRateLimit(db, req, res, { scope: 'faculty-create-student', max: 10, windowSeconds: 300, identity: `faculty:${auth.user.id}` });
    if (!allowed) return;
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const name =
      typeof body.name === 'string' ? body.name.trim().slice(0, 60) : '';
    const email = normalizeEmail(body.email);
    const username = normalizeUsername(body.username);
    const rollNo = normalizeRollNo(body.roll_no);
    const password = typeof body.password === 'string' ? body.password : '';

    if (!name) {
      return res.status(400).json({ error: 'Student name is required.' });
    }
    if (!email) {
      return res.status(400).json({ error: 'A valid student email is required.' });
    }
    if (!username || username.length < 2 || username.length > 32) {
      return res.status(400).json({
        error: 'Username must be 2–32 characters (letters, numbers, _, ., or -).',
      });
    }
    if (!rollNo) {
      return res.status(400).json({ error: 'Roll No / Student ID is required.' });
    }
    if (password.length < 8 || password.length > 128) {
      return res
        .status(400)
        .json({ error: 'Temporary password must be at least 8 characters.' });
    }

    const dupEmail = await db.query(
      'SELECT id FROM tracker_users WHERE LOWER(email) = $1',
      [email]
    );
    if (dupEmail.rows && dupEmail.rows.length > 0) {
      return res.status(409).json({ error: 'Email already exists.' });
    }
    const dupUsername = await db.query(
      'SELECT id FROM tracker_users WHERE username = $1',
      [username]
    );
    if (dupUsername.rows && dupUsername.rows.length > 0) {
      return res
        .status(409)
        .json({ error: `Username "@${username}" already exists.` });
    }
    const dupRoll = await db.query(
      'SELECT id FROM tracker_users WHERE UPPER(roll_no) = UPPER($1)',
      [rollNo]
    );
    if (dupRoll.rows && dupRoll.rows.length > 0) {
      return res
        .status(409)
        .json({ error: `Roll No "${rollNo}" already exists.` });
    }

    const passwordHash = await hashSecret(password);
    const inserted = await db.query(
      `INSERT INTO tracker_users (name, username, email, roll_no, role, password_hash, last_active_at)
       VALUES ($1, $2, $3, $4, 'student', $5, now())
       RETURNING id, name, username, email, roll_no, role, primary_category, last_active_at, created_at`,
      [name, username, email, rollNo, passwordHash]
    );

    clearCachePrefix('faculty:');
    clearCachePrefix('lb:');
    return res.status(201).json({ user: publicUser(inserted.rows[0]) });
  } catch (err) {
    if (err && err.code === '23505') {
      return res
        .status(409)
        .json({ error: 'Duplicate email, username, or Roll No.' });
    }
    console.error('API /api/faculty/students failed:', err.message);
    return res.status(500).json({ error: 'Faculty operation failed.' });
  }
}
