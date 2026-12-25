import { db } from 'hatchable';
import { requireSession } from '../lib/auth.js';
import { enforceRateLimit } from '../lib/rate-limit.js';

export const access = 'user';
export const methods = ['GET', 'POST', 'PUT', 'DELETE'];

const MAX_TITLE_LENGTH = 200;
const MAX_CONTENT_LENGTH = 100000;
const MAX_TASKS = 100;
const VALID_PRIORITIES = new Set(['must_do', 'moderate', 'can_do', 'custom']);

function cleanDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(value + 'T00:00:00.000Z');
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? null : value;
}

function cleanTasks(raw) {
  if (!Array.isArray(raw) || raw.length > MAX_TASKS) return null;
  const tasks = [];
  for (let index = 0; index < raw.length; index += 1) {
    const item = raw[index] && typeof raw[index] === 'object' ? raw[index] : {};
    const taskText = typeof item.task_text === 'string' ? item.task_text.trim().slice(0, 500) : '';
    if (!taskText) continue;
    const priority = VALID_PRIORITIES.has(item.priority) ? item.priority : 'moderate';
    const customLabel = priority === 'custom' && typeof item.custom_priority_label === 'string'
      ? item.custom_priority_label.trim().slice(0, 40) : '';
    if (priority === 'custom' && !customLabel) return null;
    tasks.push({
      task_text: taskText,
      priority,
      custom_priority_label: customLabel,
      is_completed: Boolean(item.is_completed),
      sort_order: Number.isInteger(item.sort_order) ? Math.max(0, Math.min(10000, item.sort_order)) : index
    });
  }
  return tasks;
}

function taskJson(tasks) {
  return JSON.stringify(tasks.map(task => ({
    task_text: task.task_text,
    priority: task.priority,
    custom_priority_label: task.custom_priority_label,
    is_completed: task.is_completed,
    sort_order: task.sort_order
  })));
}

const NOTE_SELECT = `
  SELECT n.id, n.note_date, n.title, n.content, n.created_at, n.updated_at,
         COALESCE(
           jsonb_agg(jsonb_build_object(
             'id', t.id,
             'task_text', t.task_text,
             'priority', t.priority,
             'custom_priority_label', t.custom_priority_label,
             'is_completed', t.is_completed,
             'sort_order', t.sort_order
           ) ORDER BY t.sort_order, t.id) FILTER (WHERE t.id IS NOT NULL),
           '[]'::jsonb
         ) AS tasks
    FROM personal_notes n
    LEFT JOIN personal_note_tasks t
      ON t.note_id = n.id AND t.user_id = n.user_id
`;

export default async function (req, res) {
  try {
    res.setHeader('Cache-Control', 'no-store');
    const auth = await requireSession(db, req);
    if (!auth.ok) return res.status(auth.status).json({ error: auth.error });
    // Notes contain private personal data: never allow shared/proxy caching.
    res.setHeader('Cache-Control', 'no-store, private');
    res.setHeader('Vary', 'Cookie');
    const userId = Number(auth.user.id);

    if (req.method !== 'GET') {
      const allowed = await enforceRateLimit(db, req, res, {
        scope: 'notes-write', max: 20, windowSeconds: 60,
        identity: `user:${userId}`, globalMax: 1000,
      });
      if (!allowed) return;
    }

    if (req.method === 'GET') {
      const date = req.query?.date ? cleanDate(String(req.query.date)) : null;
      const from = req.query?.from ? cleanDate(String(req.query.from)) : null;
      const to = req.query?.to ? cleanDate(String(req.query.to)) : null;
      if (req.query?.date && !date) return res.status(400).json({ error: 'Use a valid date in YYYY-MM-DD format.' });
      if (req.query?.from && !from) return res.status(400).json({ error: 'Use a valid start date in YYYY-MM-DD format.' });
      if (req.query?.to && !to) return res.status(400).json({ error: 'Use a valid end date in YYYY-MM-DD format.' });
      if (from && to && from > to) return res.status(400).json({ error: 'The date range is invalid.' });
      const limit = Math.max(1, Math.min(500, Number.parseInt(req.query?.limit, 10) || 250));
      const result = await db.query(
        NOTE_SELECT + `
         WHERE n.user_id = $1 AND n.archived_at IS NULL
           AND ($2::date IS NULL OR n.note_date = $2::date)
           AND ($3::date IS NULL OR n.note_date >= $3::date)
           AND ($4::date IS NULL OR n.note_date <= $4::date)
         GROUP BY n.id
         ORDER BY n.note_date DESC, n.updated_at DESC, n.id DESC
         LIMIT $5`,
        [userId, date, from, to, limit]
      );
      return res.json({ notes: result.rows || [] });
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};

    if (req.method === 'POST') {
      const noteDate = cleanDate(body.note_date);
      const title = typeof body.title === 'string' ? body.title.trim().slice(0, MAX_TITLE_LENGTH) : '';
      const content = typeof body.content === 'string' ? body.content : '';
      const tasks = cleanTasks(body.tasks || []);
      if (!noteDate) return res.status(400).json({ error: 'Choose a valid note date.' });
      if (content.length > MAX_CONTENT_LENGTH) return res.status(413).json({ error: 'This note is too long. Please split it into separate notes.' });
      if (!tasks) return res.status(400).json({ error: 'Check your task list and custom priority labels.' });
      const created = await db.query(
        `WITH new_note AS (
           INSERT INTO personal_notes (user_id, note_date, title, content)
           VALUES ($1, $2::date, $3, $4)
           RETURNING id, user_id
         ), new_tasks AS (
           INSERT INTO personal_note_tasks
             (note_id, user_id, task_text, priority, custom_priority_label, is_completed, sort_order)
           SELECT n.id, n.user_id, t.task_text, t.priority, t.custom_priority_label, t.is_completed, t.sort_order
             FROM new_note n
             CROSS JOIN LATERAL jsonb_to_recordset($5::jsonb)
               AS t(task_text text, priority text, custom_priority_label text, is_completed boolean, sort_order integer)
           RETURNING id
         )
         SELECT id FROM new_note`,
        [userId, noteDate, title, content, taskJson(tasks)]
      );
      return res.status(201).json({ success: true, note_id: Number(created.rows[0].id) });
    }

    const noteId = Number(body.note_id || req.query?.note_id);
    if (!Number.isInteger(noteId) || noteId < 1) return res.status(400).json({ error: 'A valid note_id is required.' });

    if (req.method === 'PUT') {
      const noteDate = cleanDate(body.note_date);
      const title = typeof body.title === 'string' ? body.title.trim().slice(0, MAX_TITLE_LENGTH) : '';
      const content = typeof body.content === 'string' ? body.content : '';
      const tasks = cleanTasks(body.tasks || []);
      if (!noteDate) return res.status(400).json({ error: 'Choose a valid note date.' });
      if (content.length > MAX_CONTENT_LENGTH) return res.status(413).json({ error: 'This note is too long. Please split it into separate notes.' });
      if (!tasks) return res.status(400).json({ error: 'Check your task list and custom priority labels.' });
      const owned = await db.query(
        'SELECT id FROM personal_notes WHERE id = $1 AND user_id = $2 AND archived_at IS NULL LIMIT 1',
        [noteId, userId]
      );
      if (!owned.rows?.length) return res.status(404).json({ error: 'Note not found.' });
      await db.transaction([
        {
          sql: 'UPDATE personal_notes SET note_date = $1::date, title = $2, content = $3, updated_at = now() WHERE id = $4 AND user_id = $5',
          params: [noteDate, title, content, noteId, userId]
        },
        {
          sql: 'DELETE FROM personal_note_tasks WHERE note_id = $1 AND user_id = $2',
          params: [noteId, userId]
        },
        {
          sql: `INSERT INTO personal_note_tasks
            (note_id, user_id, task_text, priority, custom_priority_label, is_completed, sort_order)
            SELECT $1, $2, t.task_text, t.priority, t.custom_priority_label, t.is_completed, t.sort_order
              FROM jsonb_to_recordset($3::jsonb)
                AS t(task_text text, priority text, custom_priority_label text, is_completed boolean, sort_order integer)`,
          params: [noteId, userId, taskJson(tasks)]
        }
      ]);
      return res.json({ success: true, note_id: noteId });
    }

    if (req.method === 'DELETE') {
      const deleted = await db.query(
        'DELETE FROM personal_notes WHERE id = $1 AND user_id = $2 RETURNING id',
        [noteId, userId]
      );
      if (!deleted.rows?.length) return res.status(404).json({ error: 'Note not found.' });
      return res.json({ success: true });
    }

    return res.status(405).json({ error: 'Method not allowed.' });
  } catch (error) {
    console.error('Notes workspace request failed:', error.message);
    return res.status(500).json({ error: 'Could not complete the notes request.' });
  }
}
