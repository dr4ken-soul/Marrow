#!/usr/bin/env bash
# verify-footage.sh - OCR every captured clip so captions can be asserted against real frames.
set -u
DIR=/root/Marrow/demo-video/assets/footage
TMP=$(mktemp -d)
for f in "$DIR"/*.mp4; do
  name=$(basename "$f" .mp4)
  dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$f")
  echo "=== $name  (${dur}s)"
  step=$(python3 -c "print(max(1.0, float('$dur')/4))")
  i=0
  while [ "$i" -lt 4 ]; do
    t=$(python3 -c "print(round($i * float('$step') + 0.6, 2))")
    ffmpeg -y -loglevel error -ss "$t" -i "$f" -frames:v 1 -vf scale=1280:-1 "$TMP/f.png"
    echo "--- t=${t}s"
    tesseract "$TMP/f.png" stdout --psm 6 2>/dev/null | tr -s '\n ' ' ' | cut -c1-420
    echo
    i=$((i+1))
  done
done
rm -rf "$TMP"
