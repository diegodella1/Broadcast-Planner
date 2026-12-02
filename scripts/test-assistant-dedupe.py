import sqlite3
from pathlib import Path
connection = sqlite3.connect(':memory:')
connection.executescript(Path('drizzle/0005_operations_assistant.sql').read_text())
sql = 'INSERT OR IGNORE INTO assistant_deliveries(id,channel,created_at,updated_at) VALUES(?,?,?,?) RETURNING id'
args = ('telegram:proposal:2026-12-11:5', 'telegram', 'now', 'now')
assert connection.execute(sql, args).fetchone()
assert connection.execute(sql, args).fetchone() is None
connection.execute("UPDATE assistant_deliveries SET status='failed'")
assert connection.execute(sql, args).fetchone() is None
assert connection.execute(sql, ('slack:proposal:2026-12-11:5','slack','now','now')).fetchone()
print('PASS: proposal revision deduplication, including failed sends; independent channels')
