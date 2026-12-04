#!/usr/bin/env bash
# fix-fonts.sh - download one latin subset file per requested weight.
set -eu
ROOT=/root/Marrow/demo-video/assets/fonts
UA='Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'
fetch () {
  local query="$1" prefix="$2"; shift 2
  curl -sSL -A "$UA" "https://fonts.googleapis.com/css2?family=$query&display=swap" -o /tmp/f.css
  python3 - "$prefix" "$@" <<'PY'
import re, subprocess, sys
prefix = sys.argv[1]; weights = sys.argv[2:]
css = open('/tmp/f.css').read()
blocks = re.findall(r'@font-face\s*\{(.*?)\}', css, re.S)
for b in blocks:
    w = re.search(r'font-weight:\s*([\d ]+)', b)
    u = re.search(r'url\((https://fonts\.gstatic\.com[^)]+\.woff2)\)', b)
    ur = re.search(r'unicode-range:\s*([^;]+)', b)
    if not (w and u): continue
    weight = w.group(1).strip().split()[-1]
    if weights and weight not in weights: continue
    if ur and 'U+0000-00FF' not in ur.group(1): continue
    out = f'/root/Marrow/demo-video/assets/fonts/{prefix}-{weight}.woff2'
    subprocess.run(['curl','-sSL','--max-time','90',u.group(1),'-o',out], check=True)
    print(f'  {prefix}-{weight}.woff2')
PY
}
fetch "Space+Grotesk:wght@500;700" SpaceGrotesk 500 700
fetch "IBM+Plex+Mono:wght@500;600" IBMPlexMono 500 600
fetch "Inter:wght@400;600" Inter 400 600
ls -la "$ROOT"
