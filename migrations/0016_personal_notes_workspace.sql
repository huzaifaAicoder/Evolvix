-- Personal Notes workspace: private, date-indexed notes with structured checklist tasks.
CREATE TABLE IF NOT EXISTS personal_notes (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES tracker_users(id) ON DELETE CASCADE,
  note_date DATE NOT NULL,
  title TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT now(),
  updated_at TIMESTAMP NOT NULL DEFAULT now(),
  archived_at TIMESTAMP,
  UNIQUE (id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_personal_notes_user_date
  ON personal_notes (user_id, note_date DESC, updated_at DESC)
  WHERE archived_at IS NULL;

CREATE TABLE IF NOT EXISTS personal_note_tasks (
  id BIGSERIAL PRIMARY KEY,
  note_id BIGINT NOT NULL,
  user_id BIGINT NOT NULL REFERENCES tracker_users(id) ON DELETE CASCADE,
  task_text TEXT NOT NULL,
  priority TEXT NOT NULL DEFAULT 'moderate'
    CHECK (priority IN ('must_do', 'moderate', 'can_do', 'custom')),
  custom_priority_label TEXT NOT NULL DEFAULT '',
  is_completed BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT now(),
  updated_at TIMESTAMP NOT NULL DEFAULT now(),
  CHECK (priority <> 'custom' OR length(btrim(custom_priority_label)) > 0),
  FOREIGN KEY (note_id, user_id) REFERENCES personal_notes(id, user_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_personal_note_tasks_note_order
  ON personal_note_tasks (note_id, user_id, sort_order, id);
CREATE INDEX IF NOT EXISTS idx_personal_note_tasks_user_priority
  ON personal_note_tasks (user_id, priority, is_completed);
