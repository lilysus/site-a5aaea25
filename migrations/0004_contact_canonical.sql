-- 0004: shipsite_contact_messages moves to the platform-canonical shape the
-- Worker inserts and QA reads: (id "msg_" + hex, path, payload JSON
-- {name, email, message}, created_at). 0002 created it with separate
-- name/email/message columns, so an existing table is rebuilt in place
-- (SQLite cannot ALTER columns) and its rows carried over as payload JSON.
ALTER TABLE shipsite_contact_messages RENAME TO shipsite_contact_messages_old_0002;
CREATE TABLE shipsite_contact_messages (
  id TEXT PRIMARY KEY,
  path TEXT NOT NULL DEFAULT '',
  payload TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);
INSERT INTO shipsite_contact_messages (id, path, payload, created_at)
  SELECT
    id,
    '',
    json_object('name', name, 'email', email, 'message', message),
    created_at
  FROM shipsite_contact_messages_old_0002;
DROP TABLE shipsite_contact_messages_old_0002;
CREATE TABLE IF NOT EXISTS contact_rate (
  ip TEXT NOT NULL,
  hour_bucket TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (ip, hour_bucket)
);
