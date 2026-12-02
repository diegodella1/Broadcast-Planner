#!/usr/bin/env python3
import base64
import http.cookiejar
import json
import os
import sys
import urllib.request
import urllib.error

assert os.environ.get('REHEARSAL_MODE') == 'true'
mode = sys.argv[1]
jar = http.cookiejar.CookieJar()
opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar))
opener.addheaders = [("User-Agent", "BroadcastPlanner-Rehearsal-Smoke/1.0")]
if mode == 'initialize':
    base = os.environ['BROADCAST_PLANNER_LOCAL_BASE_URL']
    opener.open(base + '/admin/login').read()
    csrf = next(c.value for c in jar if c.name == 'broadcast-planner_csrf')
    headers = {'Content-Type': 'application/json', 'x-csrf-token': csrf, 'Cookie': f'broadcast-planner_admin_token={os.environ["ADMIN_BOOTSTRAP_TOKEN"]}; broadcast-planner_csrf={csrf}'}
    request = urllib.request.Request(base + '/api/rehearsal', data=b'{"action":"initialize"}', headers=headers)
    assert json.load(opener.open(request))['ok']
    print('Rehearsal reset with synthetic fixtures')
else:
    base = os.environ['APP_BASE_URL']
    try:
        opener.open(base + '/admin/login')
        raise RuntimeError('Private gate is not enforced')
    except urllib.error.HTTPError as error:
        assert error.code == 401
    auth = base64.b64encode(('rehearsal:' + os.environ['REHEARSAL_ACCESS_TOKEN']).encode()).decode()
    request = urllib.request.Request(base + '/admin/login', headers={'Authorization': 'Basic ' + auth})
    assert opener.open(request).status == 200
    print('Private public URL gate verified; browser and receiver checks are separate')
