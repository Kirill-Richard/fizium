PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL DEFAULT '',
  username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  grade INTEGER NOT NULL DEFAULT 8,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);

CREATE TABLE IF NOT EXISTS user_state (
  user_id INTEGER PRIMARY KEY,
  data TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS ratings (
  user_id INTEGER PRIMARY KEY,
  rating INTEGER NOT NULL DEFAULT 1000,
  games INTEGER NOT NULL DEFAULT 0,
  wins INTEGER NOT NULL DEFAULT 0,
  losses INTEGER NOT NULL DEFAULT 0,
  draws INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_ratings_rating ON ratings(rating DESC, games DESC);

CREATE TABLE IF NOT EXISTS duel_rooms (
  code TEXT PRIMARY KEY,
  host_id INTEGER NOT NULL,
  guest_id INTEGER,
  settings TEXT NOT NULL,
  tasks TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'waiting',
  created_at INTEGER NOT NULL,
  starts_at INTEGER,
  ends_at INTEGER,
  host_score INTEGER NOT NULL DEFAULT 0,
  guest_score INTEGER NOT NULL DEFAULT 0,
  host_played INTEGER NOT NULL DEFAULT 0,
  guest_played INTEGER NOT NULL DEFAULT 0,
  host_last_correct_at INTEGER,
  guest_last_correct_at INTEGER,
  winner_id INTEGER,
  result_host INTEGER,
  rating_host_before INTEGER,
  rating_guest_before INTEGER,
  rating_host_after INTEGER,
  rating_guest_after INTEGER,
  rating_change_host INTEGER,
  rating_change_guest INTEGER,
  rating_applied INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_duel_rooms_host ON duel_rooms(host_id);
CREATE INDEX IF NOT EXISTS idx_duel_rooms_guest ON duel_rooms(guest_id);
CREATE INDEX IF NOT EXISTS idx_duel_rooms_created ON duel_rooms(created_at);

CREATE TABLE IF NOT EXISTS duel_answers (
  code TEXT NOT NULL,
  user_id INTEGER NOT NULL,
  idx INTEGER NOT NULL,
  answer TEXT NOT NULL,
  correct INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (code, user_id, idx),
  FOREIGN KEY (code) REFERENCES duel_rooms(code) ON DELETE CASCADE
);
