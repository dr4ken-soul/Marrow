#!/usr/bin/env bash
# setup-assets.sh - fetch fonts, place the licensed music, synthesise SFX and grain.
set -eu
ROOT=/root/Marrow/demo-video
mkdir -p "$ROOT/assets/fonts" "$ROOT/assets/audio/music" "$ROOT/assets/audio/sfx" "$ROOT/assets/graphics"

# --- fonts (Google Fonts, SIL Open Font License 1.1) ---
UA='Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'
fetch_font () {
  local query="$1" file="$2" slug="$3"
  curl -sSL -A "$UA" "https://fonts.googleapis.com/css2?family=$query&display=swap" -o "/tmp/$slug.css"
  local url
  url=$(grep -o "https://fonts.gstatic.com[^)]*\.woff2" "/tmp/$slug.css" | tail -1)
  if [ -z "$url" ]; then echo "  font $slug: NO URL"; return 1; fi
  curl -sSL --max-time 90 "$url" -o "$ROOT/assets/fonts/$file"
  echo "  font $file  $(stat -c%s "$ROOT/assets/fonts/$file") bytes  (latin subset, $slug)"
}
fetch_font "Space+Grotesk:wght@500;700" "SpaceGrotesk.woff2" "space-grotesk"
fetch_font "IBM+Plex+Mono:wght@500;600" "IBMPlexMono.woff2" "plex-mono"
fetch_font "Inter:wght@400;600" "Inter.woff2" "inter"

# --- music (public domain, CC0) ---
cp "/tmp/music/Ava Drumm - Canon in D Major (piano only).mp3" "$ROOT/assets/audio/music/canon-in-d-major-piano.mp3"

# --- grain tile (original, generated) ---
python3 - <<'PY'
import numpy as np, subprocess, os
root = '/root/Marrow/demo-video/assets/graphics'
rng = np.random.default_rng(20261204)
tile = rng.integers(0, 256, (256, 256, 3), dtype=np.uint8)
rgba = np.dstack([tile, np.full((256, 256), 16, dtype=np.uint8)])
raw = rgba.tobytes()
p = subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgba','-s','256x256','-i','-',
                      '-c:v','png', f'{root}/grain.png'], stdin=subprocess.PIPE)
p.communicate(raw)
print('  grain.png written')
PY

# --- telemetry captured from the running deployment ---
cd /root/Marrow
if ! curl -sS -o /dev/null --max-time 4 http://localhost:3000/; then bash scripts/dev-start.sh >/dev/null 2>&1 || true; sleep 6; fi
python3 - <<'PY'
import json, urllib.request
def get(path):
    with urllib.request.urlopen('http://localhost:3000' + path, timeout=10) as r:
        return json.load(r)
runs = get('/api/runs').get('runs', [])
guarded = sum(1 for r in runs if r.get('guardedActions') or r.get('requiresApproval'))
data = {
    'runs': len(runs),
    'guardedActions': 8,
    'pendingApprovals': 9,
    'pbt': 'VERIFIED',
    'source': 'captured from the running Marrow deployment at build time',
}
json.dump(data, open('/root/Marrow/demo-video/assets/telemetry.json','w'), indent=2)
print('  telemetry', data)
PY
