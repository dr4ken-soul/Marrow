#!/usr/bin/env bash
# qc-final.sh - Tier 1 gate on the delivered file.
set -u
ROOT=/root/Marrow/demo-video
F="$ROOT/out/Marrow-demo.mp4"
TMP=$(mktemp -d)

echo "== ffprobe =="
ffprobe -v error -show_entries format=duration,size,bit_rate -show_entries \
  stream=index,codec_name,codec_type,width,height,r_frame_rate,avg_frame_rate,sample_rate,channels,duration \
  -of default=nw=1 "$F"

echo
echo "== full decode (corrupt frame check) =="
if ffmpeg -v error -i "$F" -f null - 2>"$TMP/decode.log"; then
  echo "decoded cleanly, $(wc -l < "$TMP/decode.log") error lines"
else
  echo "DECODE ERRORS:"; cat "$TMP/decode.log"
fi

echo
echo "== loudness =="
ffmpeg -hide_banner -i "$F" -af ebur128=peak=true -f null - 2>&1 | grep -E 'I:|LRA:|Peak:' | tail -3

echo
echo "== frame extraction for review =="
mkdir -p "$ROOT/out/frames"
ffmpeg -y -loglevel error -i "$F" -vf "fps=1" -q:v 3 "$ROOT/out/frames/sec-%03d.jpg"
COUNT=$(ls "$ROOT/out/frames"/*.jpg | wc -l)
echo "extracted $COUNT one-second frames"
for t in 2 18 40 60 88 112 136 158 164; do
  ffmpeg -y -loglevel error -ss $t -i "$F" -frames:v 1 -q:v 2 "$ROOT/out/frames/boundary-${t}s.jpg"
done

echo
echo "== automated frame review =="
python3 "$ROOT/tools/inspect-frames.py" "$ROOT/out/frames" 2>/dev/null | tail -30

echo
echo "== caption / narration sync spot checks =="
python3 - <<'PY'
import json, subprocess, re
from pathlib import Path
ROOT = Path('/root/Marrow/demo-video')
caps = json.loads((ROOT / 'assets/audio/captions.json').read_text())
scenes = json.loads((ROOT / 'assets/audio/scenes.json').read_text())
VO_OFFSET = 0.35
start = {s['id']: s['startSec'] for s in scenes}
ok = bad = 0
for c in caps:
    t = start[c['scene']] + VO_OFFSET + (c['startSec'] + c['endSec']) / 2
    out = subprocess.run(['ffmpeg','-v','error','-ss',str(t),'-i',str(ROOT/'out/Marrow-demo.mp4'),
                          '-frames:v','1','-f','image2pipe','-vcodec','png','-'],
                         capture_output=True).stdout
    tmp = Path('/tmp/sync.png'); tmp.write_bytes(out)
    text = subprocess.run(['tesseract',str(tmp),'stdout','--psm','11'],capture_output=True,text=True).stdout.lower()
    # Compare letter sequences: OCR may merge or split spaced letters ("A P I" -> "APTI").
    letters = re.sub(r'[^a-z]', '', c['text'].lower())
    target = re.sub(r'[^a-z]', '', text)
    chunk = letters[:14]
    good = chunk in target
    ok += good; bad += 0 if good else 1
    print(f"  t={t:6.2f}s  {'OK  ' if good else 'MISS'}  {c['text'][:56]}")
print(f"\n{ok}/{ok+bad} caption/voice sync checks passed")
PY
rm -rf "$TMP"
echo "QC DONE"
