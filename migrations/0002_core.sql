-- 0002_core: accounts, sessions, subscriptions, saved presets, contact rate limiting.
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  google_sub TEXT UNIQUE NOT NULL,
  email TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  expires_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE TABLE IF NOT EXISTS subscriptions (
  user_id TEXT PRIMARY KEY REFERENCES users(id),
  plan TEXT,
  status TEXT,
  provider_subscription_id TEXT,
  renews_at TEXT,
  cancel_at_period_end INTEGER DEFAULT 0
);
CREATE TABLE IF NOT EXISTS saved_presets (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  label TEXT NOT NULL,
  seconds INTEGER NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_presets_user ON saved_presets(user_id);
-- Contact messages, as backend/routes.mjs stores them.
CREATE TABLE IF NOT EXISTS shipsite_contact_messages (
  id TEXT PRIMARY KEY,
  name TEXT,
  email TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TEXT NOT NULL
);
-- Contact rate limiting: 5 stored messages per visitor IP per hour.
CREATE TABLE IF NOT EXISTS contact_rate (
  ip TEXT NOT NULL,
  hour_bucket TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (ip, hour_bucket)
);
-- Short-lived OAuth state values (start -> callback), so the callback cannot be replayed or forged.
CREATE TABLE IF NOT EXISTS oauth_states (
  state TEXT PRIMARY KEY,
  return_to TEXT,
  created_at TEXT NOT NULL
);
