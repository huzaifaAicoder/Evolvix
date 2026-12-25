CREATE TABLE IF NOT EXISTS dsa_days (
  day_number INTEGER PRIMARY KEY CHECK (day_number >= 1 AND day_number <= 111),
  problem_name TEXT NOT NULL DEFAULT '',
  topic_tag TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Solved', 'Revised', 'Pending')),
  notes TEXT NOT NULL DEFAULT '',
  solved_date DATE,
  created_at TIMESTAMP NOT NULL DEFAULT now(),
  updated_at TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS challenge_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  challenge_title TEXT NOT NULL DEFAULT '111-Day DSA in C Tracker',
  subtitle TEXT NOT NULL DEFAULT 'ALTA Fundamentals 111 · Pre-APEX · C Language',
  start_date DATE NOT NULL DEFAULT '2026-12-19',
  daily_goal TEXT NOT NULL DEFAULT '1 problem / day',
  updated_at TIMESTAMP NOT NULL DEFAULT now()
);
