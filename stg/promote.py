#!/usr/bin/env python3
"""Copy design changes from staging back to production, without the staging-only bits."""
import os, re, shutil, sys, filecmp
STG, PROD = sys.argv[1], sys.argv[2]
SKIP = {'.git', '.github', 'CNAME', 'robots.txt', 'sitemap.xml', 'stg', 'README.md', 'PUBLICAR-PLUS.md'}
changed = []
for root, dirs, files in os.walk(STG):
    rel = os.path.relpath(root, STG)
    dirs[:] = [d for d in dirs if not (rel == '.' and d in SKIP)]
    for f in files:
        if rel == '.' and f in SKIP: continue
        s, d = os.path.join(root, f), os.path.join(PROD, rel, f)
        if f.endswith('.html'):
            h = re.sub(r'<!--staging-->.*?<!--/staging-->', '', open(s, encoding='utf-8').read(), flags=re.S)
            if os.path.exists(d) and open(d, encoding='utf-8').read() == h: continue
            os.makedirs(os.path.dirname(d), exist_ok=True); open(d, 'w', encoding='utf-8').write(h)
        else:
            if os.path.exists(d) and filecmp.cmp(s, d, shallow=False): continue
            os.makedirs(os.path.dirname(d), exist_ok=True); shutil.copy2(s, d)
        changed.append(os.path.join(rel, f))
print('\n'.join(changed) or 'nothing changed')
