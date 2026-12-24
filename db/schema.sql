-- D1 schema for musahih.saiff.cyou
-- Every saved check is a row; the share code is the public key.

CREATE TABLE IF NOT EXISTS checks (
  code        TEXT PRIMARY KEY,
  original    TEXT NOT NULL,
  corrected   TEXT NOT NULL,
  score       INTEGER NOT NULL,
  edits       INTEGER NOT NULL,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_checks_created_at ON checks (created_at);
