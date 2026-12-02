#!/usr/bin/env python3
"""Provision a fresh isolated local binding store; never reads production data."""
import json
import os
from pathlib import Path
import secrets
import subprocess
import uuid

repo = Path(__file__).resolve().parent.parent
root = Path('/home/diego/.local/share/broadcast-planner-rehearsal')
shared = root / 'shared'
shared.mkdir(parents=True, exist_ok=True)
os.chmod(shared, 0o700)
env = shared / '.env'
if env.exists():
    import sys
    if '--resume' not in sys.argv:
        raise SystemExit('Rehearsal already initialized; use --resume to finish schema setup without replacing credentials')
    config = json.loads((repo / 'wrangler.jsonc').read_text())
    assert config['d1_databases'][0]['database_name'] == 'broadcast-planner-rehearsal-db'
    values = dict(line.split('=', 1) for line in env.read_text().splitlines())
    access = dict(line.split(': ', 1) for line in (shared / 'access.txt').read_text().splitlines())
    wrangler = str(repo / 'node_modules/.bin/wrangler')
    subprocess.run([wrangler, 'd1', 'migrations', 'apply', 'broadcast-planner-rehearsal-db', '--local'], cwd=repo, check=True)
    token_hash = __import__('hashlib').sha256(access['Operator token'].encode()).hexdigest()
    seed = shared / 'initial.sql'
    seed.write_text(f"INSERT OR IGNORE INTO rehearsal_instance VALUES('{values['REHEARSAL_INSTANCE_ID']}','2026-12-10T20:00:00.000Z',strftime('%Y-%m-%dT%H:%M:%fZ','now'));\nINSERT OR IGNORE INTO admin_operators(id,handle,display_name,role,token_hash,status,created_at,updated_at) VALUES('{uuid.uuid4()}','dubai-producer','Dubai Producer','operator','{token_hash}','active',datetime('now'),datetime('now'));")
    seed.chmod(0o600)
    subprocess.run([wrangler, 'd1', 'execute', 'broadcast-planner-rehearsal-db', '--local', '--file', str(seed)], cwd=repo, check=True)
    raise SystemExit(0)
instance = 'dubai-' + str(uuid.uuid4())
operator_token = secrets.token_urlsafe(24)
gate_token = secrets.token_urlsafe(24)
origin = 'https://rehearsal-broadcast-planner.diegodella.ar'
values = {
    'APP_ENCRYPTION_KEY': __import__('base64').b64encode(secrets.token_bytes(32)).decode(),
    'ADMIN_BOOTSTRAP_TOKEN': secrets.token_urlsafe(32), 'OUTPUT_CAPTURE_TOKEN': secrets.token_urlsafe(32),
    'REHEARSAL_ACCESS_TOKEN': gate_token, 'REHEARSAL_MODE': 'true', 'REHEARSAL_INSTANCE_ID': instance,
    'PLANNER_TOMORROW_ENABLED': 'true', 'PLANNER_AI_MODE': 'off',
    'DIRECT_OUTPUT_ENABLED': 'false', 'TELEGRAM_ENABLED': 'false', 'SLACK_ENABLED': 'false',
    'APP_BASE_URL': origin, 'NEXT_PUBLIC_APP_BASE_URL': origin, 'PORT': '3462', 'HOSTNAME': '127.0.0.1',
}
env.write_text(''.join(f'{k}={v}\n' for k, v in values.items()))
env.chmod(0o600)
(shared / 'access.txt').write_text(f'Private gate user: rehearsal\nPrivate gate password: {gate_token}\nOperator handle: dubai-producer\nOperator token: {operator_token}\nCapture token: {values["OUTPUT_CAPTURE_TOKEN"]}\n')
(shared / 'access.txt').chmod(0o600)
config = {'name': 'broadcast-planner-rehearsal', 'main': '.open-next/worker.js', 'compatibility_date': '2026-04-15', 'compatibility_flags': ['nodejs_compat'],
    'assets': {'directory': '.open-next/assets', 'binding': 'ASSETS'},
    'd1_databases': [{'binding':'DB', 'database_name':'broadcast-planner-rehearsal-db', 'database_id':str(uuid.uuid4()), 'migrations_dir':'./drizzle'}],
    'r2_buckets':[{'binding':'MEDIA_BUCKET','bucket_name':'broadcast-planner-rehearsal-media'}],
    'kv_namespaces':[{'binding':'SLIDE_DATA_KV','id':uuid.uuid4().hex}]}
(repo / 'wrangler.jsonc').write_text(json.dumps(config, indent=2)+'\n')
(repo / '.env').symlink_to(env)
(root / 'wrangler-state').mkdir(exist_ok=True)
(repo / '.wrangler').symlink_to(root / 'wrangler-state', target_is_directory=True)
wrangler = str(repo / 'node_modules/.bin/wrangler')
subprocess.run([wrangler, 'd1', 'migrations', 'apply', 'broadcast-planner-rehearsal-db', '--local'], cwd=repo, check=True)
token_hash = __import__('hashlib').sha256(operator_token.encode()).hexdigest()
sql = f"INSERT INTO rehearsal_instance VALUES('{instance}','2026-12-10T20:00:00.000Z',strftime('%Y-%m-%dT%H:%M:%fZ','now'));\nINSERT INTO admin_operators(id,handle,display_name,role,token_hash,status,created_at,updated_at) VALUES('{uuid.uuid4()}','dubai-producer','Dubai Producer','operator','{token_hash}','active',datetime('now'),datetime('now'));"
seed = shared / 'initial.sql'
seed.write_text(sql)
seed.chmod(0o600)
subprocess.run([wrangler, 'd1', 'execute', 'broadcast-planner-rehearsal-db', '--local', '--file', str(seed)], cwd=repo, check=True)
print('Rehearsal provisioned. Credentials stored privately in', shared / 'access.txt')
