#!/usr/bin/env bash
# Capture all demo footage in one detached job (tool timeouts must not kill it).
set -u
cd /root/Marrow || exit 1
mkdir -p demo-video/analysis demo-video/assets/footage

if ! curl -sS -o /dev/null --max-time 5 http://localhost:3000/; then
  bash scripts/dev-start.sh
  for i in $(seq 1 40); do
    curl -sS -o /dev/null --max-time 3 http://localhost:3000/ && break
    sleep 1
  done
fi
echo "app: $(curl -sS -o /dev/null -w '%{http_code}' --max-time 5 http://localhost:3000/)"

node demo-video/tools/capture-footage.mjs

# Convert the recorded webm to mp4 for the compositor.
for f in demo-video/assets/footage/*.webm; do
  [ -e "$f" ] || continue
  base="${f%.webm}"
  ffmpeg -y -loglevel error -i "$f" -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -r 30 "${base}.mp4"
  echo "converted $(basename "$base")"
done
rm -rf demo-video/assets/footage/_tmp_*
ls -la demo-video/assets/footage/
echo "CAPTURE DONE"
