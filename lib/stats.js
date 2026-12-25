export const TOTAL_DAYS = 111;
export const MIN_TARGET_DAYS = 1;
export const MAX_TARGET_DAYS = 365;
export const VALID_STATUSES = ['Solved', 'Revised', 'Pending'];

export function clampTargetDays(raw) {
  const n = Number(raw);
  if (!Number.isFinite(n) || n < MIN_TARGET_DAYS) return TOTAL_DAYS;
  return Math.min(MAX_TARGET_DAYS, Math.floor(n));
}

export function buildFullDaysList(dbRows, targetDays = TOTAL_DAYS) {
  const total = clampTargetDays(targetDays);
  const map = new Map();
  for (const row of dbRows) {
    const dayNum = Number(row.day_number);
    map.set(dayNum, {
      day_number: dayNum,
      problem_name: row.problem_name || '',
      topic_tag: row.topic_tag || '',
      subtopic: row.subtopic || '',
      learning_type: row.learning_type || '',
      tags: Array.isArray(row.tags) ? row.tags : (typeof row.tags === 'string' ? (() => { try { const parsed = JSON.parse(row.tags); return Array.isArray(parsed) ? parsed : []; } catch (_) { return []; } })() : []),
      status: VALID_STATUSES.includes(row.status) ? row.status : 'Pending',
      notes: row.notes || '',
      solved_date: row.solved_date ? String(row.solved_date).slice(0, 10) : '',
      updated_at: row.updated_at ? new Date(row.updated_at).toISOString() : null,
    });
  }

  const days = [];
  for (let d = 1; d <= total; d++) {
    if (map.has(d)) {
      days.push(map.get(d));
    } else {
      days.push({
        day_number: d,
        problem_name: '',
        topic_tag: '',
        subtopic: '',
        learning_type: '',
        tags: [],
        status: 'Pending',
        notes: '',
        solved_date: '',
        updated_at: null,
      });
    }
  }
  return days;
}

export function computeStats(days, targetDays, expectedCurrentDay = null) {
  const total = clampTargetDays(
    targetDays !== undefined ? targetDays : days.length || TOTAL_DAYS
  );
  let solved = 0;
  let revised = 0;
  let pending = 0;
  let longestStreak = 0;
  let running = 0;
  let lastCompletedDay = 0;
  const topicMap = new Map();
  const tagMap = new Map();

  for (const day of days) {
    const isDone = day.status === 'Solved' || day.status === 'Revised';
    if (day.status === 'Solved') solved++;
    else if (day.status === 'Revised') revised++;
    else pending++;

    if (isDone) {
      running++;
      lastCompletedDay = day.day_number;
      if (running > longestStreak) longestStreak = running;
      const topic = (day.topic_tag || '').trim() || 'Untagged';
      topicMap.set(topic, (topicMap.get(topic) || 0) + 1);
      const dayTags = Array.isArray(day.tags) ? day.tags : [];
      for (const rawTag of dayTags) {
        const tag = String(rawTag).trim().replace(/^#/, '').slice(0, 32);
        if (tag) tagMap.set(tag, (tagMap.get(tag) || 0) + 1);
      }
    } else {
      running = 0;
    }
  }

  // Current streak: consecutive completed days ending at the highest completed day
  let currentStreak = 0;
  if (lastCompletedDay > 0) {
    for (let i = lastCompletedDay - 1; i >= 0; i--) {
      if (!days[i]) break;
      const st = days[i].status;
      if (st === 'Solved' || st === 'Revised') {
        currentStreak++;
      } else {
        break;
      }
    }
  }
  // If more than one full challenge day has passed since the last completion,
  // the live streak is broken. Historical completion and longest streak remain.
  if (Number.isInteger(expectedCurrentDay) && lastCompletedDay < expectedCurrentDay - 1) {
    currentStreak = 0;
  }

  const completed = solved + revised;
  const percent = total > 0 ? Number(((completed / total) * 100).toFixed(1)) : 0;

  const topicBreakdown = Array.from(topicMap.entries())
    .map(([topic, count]) => ({ topic, count }))
    .sort((a, b) => b.count - a.count || a.topic.localeCompare(b.topic));
  const tagBreakdown = Array.from(tagMap.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));

  return {
    totalDays: total,
    solved,
    revised,
    pending,
    completed,
    percent,
    currentStreak,
    longestStreak,
    lastCompletedDay,
    topicBreakdown,
    tagBreakdown,
  };
}
