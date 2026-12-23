#!/usr/bin/env python3
"""Copy the production site (resalta) into the staging repo and add the staging-only bits.
Staging-only bits are marked so promote.py can strip them when design changes go back to production."""
import os, re, shutil, sys
PROD, STG = sys.argv[1], sys.argv[2]
SKIP = {'.git', '.github', 'CNAME', 'robots.txt', 'sitemap.xml', '_staging'}
for root, dirs, files in os.walk(PROD):
    rel = os.path.relpath(root, PROD)
    dirs[:] = [d for d in dirs if not (rel == '.' and d in SKIP)]
    for f in files:
        if rel == '.' and f in SKIP: continue
        s, d = os.path.join(root, f), os.path.join(STG, rel, f)
        os.makedirs(os.path.dirname(d), exist_ok=True); shutil.copy2(s, d)
TAG = '<!--staging--><script src="/_staging/staging.js"></script><meta name="robots" content="noindex,nofollow"><!--/staging-->'
n = 0
for root, dirs, files in os.walk(STG):
    if '.git' in root.split(os.sep) or '_staging' in root.split(os.sep): continue
    for f in files:
        if not f.endswith('.html'): continue
        p = os.path.join(root, f); h = open(p, encoding='utf-8').read()
        h = re.sub(r'<!--staging-->.*?<!--/staging-->', '', h, flags=re.S)
        h2 = re.sub(r'(<head[^>]*>)', lambda m: m.group(1) + TAG, h, count=1)
        if h2 != h: n += 1
        open(p, 'w', encoding='utf-8').write(h2)
open(os.path.join(STG, 'CNAME'), 'w').write('staging.resalta.co\n')
open(os.path.join(STG, 'robots.txt'), 'w').write('User-agent: *\nDisallow: /\n')
print('pages tagged:', n)
