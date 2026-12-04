#!/usr/bin/env bash
# generate-vo.sh - render the narration with Piper (public-domain British voice).
set -eu
MODEL=/tmp/en_GB-cori-high.onnx
RAW=/root/Marrow/demo-video/assets/audio/raw
mkdir -p "$RAW"
while IFS='|' read -r id text; do
  [ -n "$id" ] || continue
  printf '%s' "$text" | piper -m "$MODEL" -c /tmp/en_GB-cori-high.onnx.json -f "$RAW/scene-$id.wav" --length-scale "${LENGTH_SCALE:-1.12}" --noise-scale 0.6 --noise-w-scale 0.8
  d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$RAW/scene-$id.wav")
  w=$(printf '%s' "$text" | wc -w)
  printf 'scene-%s  %ss  %s words  %s wpm\n' "$id" "$d" "$w" "$(python3 -c "print(round($w/($d/60)))")"
done < /tmp/vo.txt
