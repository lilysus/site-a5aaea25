-- shipsite_events: the site's event record (plan owner-accounts.md, "Events").
-- One row per occurrence, written by POST /api/_site/events (client events, id "evt_…")
-- or by the Worker's own payment code (id "evs_…", not through that route).
CREATE TABLE IF NOT EXISTS shipsite_events (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  path TEXT NOT NULL DEFAULT '',
  props TEXT NOT NULL DEFAULT '',
  occurred_at TEXT NOT NULL,
  sid TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_shipsite_events_occurred_at ON shipsite_events (occurred_at);
