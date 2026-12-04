#!/usr/bin/env bash
# finalise.sh - concatenate the rendered chunks, mux the soundtrack, run the QC gate.
set -u
ROOT=/root/Marrow/demo-video
cd "$ROOT"
CHROME=/opt/playwright/chromium-1255/chrome-linux64/chrome

# 1. make sure every chunk exists and has the expected frame count
EXPECTED="480 600 600 720 780 720 720 300"
i=0
for want in $EXPECTED; do
  i=$((i+1))
  f="out/chunks/chunk-${i}.mp4"
  if [ ! -s "$f" ]; then echo "MISSING CHUNK $i"; exit 1; fi
  got=$(ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames -of csv=p=0 "$f")
  echo "chunk $i: frames=$got (expected $want)"
  [ "$got" = "$want" ] || echo "  WARNING: frame count mismatch on chunk $i"
done

# 2. concat
: > out/chunks.txt
for f in out/chunks/chunk-*.mp4; do echo "file '$PWD/$f'" >> out/chunks.txt; done
ffmpeg -y -loglevel error -f concat -safe 0 -i out/chunks.txt -c copy out/marrow-demo-video.mp4
echo "picture: $(ffprobe -v error -show_entries format=duration -of csv=p=0 out/marrow-demo-video.mp4)s"

# 3. mux the soundtrack
bash tools/mux-final.sh

# 4. QC gate
bash tools/qc-final.sh
