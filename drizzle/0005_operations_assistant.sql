CREATE TABLE IF NOT EXISTS assistant_deliveries (
 id TEXT PRIMARY KEY,
 channel TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'claimed',
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL
);
