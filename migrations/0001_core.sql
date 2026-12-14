-- Running Monster: core tables (plan, sessions, strength templates, set logs)
CREATE TABLE availability (
  weekday INTEGER NOT NULL,          -- 0 = lundi ... 6 = dimanche
  slot TEXT NOT NULL,                -- matin | midi | soir | fixe
  label TEXT NOT NULL,               -- ex. "Midi (TT)", "16h"
  certainty TEXT NOT NULL DEFAULT 'sure', -- sure | maybe
  PRIMARY KEY (weekday, slot)
);

CREATE TABLE weeks (
  start_date TEXT PRIMARY KEY,       -- lundi, YYYY-MM-DD
  notes TEXT,
  review TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE strength_templates (
  id TEXT PRIMARY KEY,               -- legs_a | legs_b | upper
  name TEXT NOT NULL,
  focus TEXT NOT NULL
);

CREATE TABLE template_exercises (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  template_id TEXT NOT NULL REFERENCES strength_templates(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  name TEXT NOT NULL,
  sets INTEGER NOT NULL,
  reps INTEGER NOT NULL,
  rest_sec INTEGER NOT NULL DEFAULT 90
);

CREATE TABLE planned_sessions (
  id TEXT PRIMARY KEY,
  week_start TEXT NOT NULL REFERENCES weeks(start_date) ON DELETE CASCADE,
  date TEXT NOT NULL,                -- YYYY-MM-DD
  slot TEXT NOT NULL,                -- matin | midi | soir | libre | HH:MM
  sort INTEGER NOT NULL DEFAULT 0,
  type TEXT NOT NULL CHECK (type IN ('course','muscu','hyrox','abcore','balance','pilates','repos')),
  title TEXT NOT NULL,
  details TEXT,
  template_id TEXT REFERENCES strength_templates(id),
  priority TEXT NOT NULL DEFAULT 'core' CHECK (priority IN ('core','bonus')),
  locked INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'todo' CHECK (status IN ('todo','done','partial','skipped')),
  done_source TEXT CHECK (done_source IN ('manual','whoop')),
  whoop_workout_id TEXT,
  feeling INTEGER CHECK (feeling BETWEEN 1 AND 5),
  note TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_sessions_week ON planned_sessions(week_start, date, sort);

CREATE TABLE set_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id TEXT NOT NULL REFERENCES planned_sessions(id) ON DELETE CASCADE,
  exercise TEXT NOT NULL,
  set_no INTEGER NOT NULL,
  reps INTEGER NOT NULL,
  weight_kg REAL,
  rpe REAL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_sets_session ON set_logs(session_id);
CREATE INDEX idx_sets_exercise ON set_logs(exercise, created_at);
