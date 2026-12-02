#!/usr/bin/env python3
"""Exercise the migration guards against real SQLite, including transaction rollback."""
from pathlib import Path
import sqlite3

db = sqlite3.connect(':memory:')
for migration in sorted((Path(__file__).resolve().parent.parent / 'drizzle').glob('[0-9]*.sql')):
    db.executescript(migration.read_text())
db.execute("INSERT INTO program_days(id,air_date,created_at,updated_at) VALUES('day','2026-12-11',datetime('now'),datetime('now'))")
version = db.execute('SELECT version FROM planner_revision').fetchone()[0]
db.execute("UPDATE program_days SET title='Concurrent edit' WHERE id='day'")
db.commit()
try:
    with db:
        db.execute('INSERT INTO planner_assertion VALUES(?, CASE WHEN (SELECT version FROM planner_revision)=? THEN 1 ELSE 0 END)', ('stale', version))
        db.execute("UPDATE program_days SET title='Overwritten' WHERE id='day'")
    raise AssertionError('Stale approval unexpectedly succeeded')
except sqlite3.IntegrityError:
    pass
assert db.execute('SELECT title FROM program_days').fetchone()[0] == 'Concurrent edit'
version = db.execute('SELECT version FROM planner_revision').fetchone()[0]
try:
    with db:
        db.execute('INSERT INTO planner_assertion VALUES(?, CASE WHEN (SELECT version FROM planner_revision)=? THEN 1 ELSE 0 END)', ('fresh', version))
        db.execute("UPDATE program_days SET title='Partial mutation' WHERE id='day'")
        db.execute("INSERT INTO audit_log(id,actor,action,entity_type) VALUES('audit',NULL,'approved','day')")
    raise AssertionError('Audit failure unexpectedly committed')
except sqlite3.IntegrityError:
    pass
assert db.execute('SELECT title FROM program_days').fetchone()[0] == 'Concurrent edit'
assert db.execute('SELECT version FROM planner_revision').fetchone()[0] == version
assert db.execute('SELECT count(*) FROM planner_assertion').fetchone()[0] == 0
print('PASS: concurrent-edit rejection; audit failure rolls back writes and revision; no partial approval')
