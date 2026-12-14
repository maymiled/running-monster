-- WHOOP cache (filled by the sync every 3 hours).
CREATE TABLE whoop_recovery (
  cycle_id TEXT PRIMARY KEY,
  date TEXT NOT NULL,                 -- wake-up day, Europe/Paris
  recovery_pct REAL,
  hrv_ms REAL,
  resting_hr REAL,
  spo2_pct REAL,
  skin_temp_c REAL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_recovery_date ON whoop_recovery(date);

CREATE TABLE whoop_sleep (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,                 -- wake-up day
  nap INTEGER NOT NULL DEFAULT 0,
  asleep_h REAL,
  deep_min INTEGER,
  rem_min INTEGER,
  performance_pct REAL,
  efficiency_pct REAL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_sleep_date ON whoop_sleep(date);

CREATE TABLE whoop_workouts (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  start_local TEXT NOT NULL,
  sport TEXT NOT NULL,
  duration_min INTEGER,
  strain REAL,
  avg_hr INTEGER,
  max_hr INTEGER,
  distance_km REAL,
  z1_min INTEGER, z2_min INTEGER, z3_min INTEGER, z4_min INTEGER, z5_min INTEGER,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_workouts_date ON whoop_workouts(date);

CREATE TABLE whoop_cycles (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  day_strain REAL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_cycles_date ON whoop_cycles(date);

CREATE TABLE sync_state (
  key TEXT PRIMARY KEY,               -- whoop
  last_ok TEXT,
  last_error TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
