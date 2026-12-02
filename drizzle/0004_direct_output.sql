CREATE TABLE direct_output (
 id INTEGER PRIMARY KEY CHECK(id=1), desired TEXT NOT NULL DEFAULT 'stopped',
 version INTEGER NOT NULL DEFAULT 0, encrypted_destination TEXT, destination_host TEXT,
 state TEXT NOT NULL DEFAULT 'stopped', error_code TEXT, heartbeat_at TEXT,
 updated_at TEXT NOT NULL
);
INSERT INTO direct_output(id,updated_at) VALUES(1,datetime('now'));
