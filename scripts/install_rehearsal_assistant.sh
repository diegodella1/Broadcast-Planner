#!/usr/bin/env bash
set -euo pipefail
repo_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
root=/home/diego/.local/share/broadcast-planner-rehearsal
revision="$(git -C "$repo_dir" rev-parse --short HEAD)"
release="$root/assistant-releases/$revision"
# The worker has no operator, capture or encoder credentials.
python3 - "$root" <<'PYENV'
import os, sys
from pathlib import Path
root = Path(sys.argv[1])
values = dict(line.split('=', 1) for line in (root/'shared/.env').read_text().splitlines() if '=' in line and not line.startswith('#'))
assert values.get('REHEARSAL_MODE') == 'true', 'Private rehearsal required'
token = values.get('ASSISTANT_CONTROL_TOKEN', '')
assert len(token) >= 32 and all(c.isalnum() or c in '_-' for c in token), 'Configure a separate control token'
p = root/'shared/assistant.env'
fd = os.open(p, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
with os.fdopen(fd, 'w') as f:
    f.write('ASSISTANT_APP_URL=http://127.0.0.1:3496\nASSISTANT_CONTROL_TOKEN='+token+'\n')
os.chmod(p, 0o600)
PYENV
mkdir -p "$release/scripts"
cp -a "$repo_dir/scripts/assistant" "$release/scripts/"
ln -sfn "$release" "$root/assistant.next"
mv -Tf "$root/assistant.next" "$root/assistant"
sudo cp "$repo_dir/deploy/systemd/broadcast-planner-assistant.service" /etc/systemd/system/broadcast-planner-assistant.service
sudo systemctl daemon-reload
sudo systemctl enable --now broadcast-planner-assistant.service
sudo systemctl restart broadcast-planner-assistant.service
echo "Private assistant worker installed at revision $revision; channel enablement remains in admin Settings."
