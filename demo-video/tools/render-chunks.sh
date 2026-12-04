#!/usr/bin/env bash
# render-chunks.sh - render the film in scene-sized chunks and skip finished ones.
# The sandbox container restarts periodically, so each chunk is a restartable unit.
set -u
ROOT=/root/Marrow/demo-video
cd "$ROOT"
CHROME=/opt/playwright/chromium-1255/chrome-linux64/chrome
mkdir -p out/chunks
BOUNDS="0:479 480:1079 1080:1739 1740:2459 2460:3239 3240:3959 3960:4679 4680:4979"
i=0
for range in $BOUNDS; do
  i=$((i+1))
  start="${range%%:*}"; end="${range##*:}"
  out="out/chunks/chunk-${i}.mp4"
  if [ -s "$out" ]; then echo "chunk $i already done"; continue; fi
  echo "=== rendering chunk $i (frames $start-$end) ==="
  npx remotion render src/index.ts MarrowDemo "$out" \
    --codec=h264 --crf=17 --concurrency=1 \
    --offthreadvideo-cache-size-in-bytes=402653184 \
    --browser-executable="$CHROME" \
    --frames="$start-$end" >> analysis/render.log 2>&1
  echo "chunk $i exit=$? size=$(stat -c%s "$out" 2>/dev/null || echo 0)"
done
echo "ALL CHUNKS DONE"
