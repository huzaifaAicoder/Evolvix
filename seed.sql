INSERT INTO challenge_settings (id, challenge_title, subtitle, start_date, daily_goal)
SELECT 1, '111-Day DSA in C Tracker', 'ALTA Fundamentals 111 · Pre-APEX · C Language', '2026-12-19', '1 problem / day'
WHERE NOT EXISTS (SELECT 1 FROM challenge_settings WHERE id = 1);

INSERT INTO dsa_days (day_number, problem_name, topic_tag, status, notes, solved_date)
SELECT 1, 'Age Estimate From Days Lived', 'Basics & Math', 'Solved', 'Day 1 kick-off in C! Calculated approximate age from total days lived using integer division and modulo.', '2026-12-19'
WHERE NOT EXISTS (SELECT 1 FROM dsa_days WHERE day_number = 1);
