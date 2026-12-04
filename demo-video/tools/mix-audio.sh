#!/usr/bin/env bash
# mix-audio.sh - narration, music and synthesised SFX into the final soundtrack.
set -eu
ROOT=/root/Marrow/demo-video
OUT="$ROOT/out"
A="$ROOT/assets/audio"
mkdir -p "$A/sfx" "$A/mixed"

# --- synthesised sound effects (original, no third-party recordings) ---
python3 "$ROOT/tools/make-sfx.py"

# --- narration bed: each scene delayed to its slot, then summed ---
python3 "$ROOT/tools/build-narration-bed.py"

# --- music: trim the licence-covered performance to the film length ---
ffmpeg -y -loglevel error -ss 48 -t 169 -i "$A/music/canon-in-d-major-piano.mp3" \
  -af "aresample=48000,aformat=channel_layouts=stereo,volume=0.62,afade=t=in:st=0:d=1.6,afade=t=out:st=162:d=4" \
  "$A/mixed/music.wav"

# --- mix: sidechain ducking keyed by the narration, guardrail dip, limiter ---
ffmpeg -y -loglevel error \
  -i "$A/mixed/narration.wav" -i "$A/mixed/music.wav" \
  -filter_complex "\
[0:a]loudnorm=I=-16:TP=-1.5:LRA=11[n];\
[1:a]volume='if(between(t,82,108),0.5,1)':eval=frame[m];\
[m][n]sidechaincompress=threshold=0.035:ratio=8:attack=12:release=420:makeup=1[ducked];\
[ducked][n]amix=inputs=2:duration=longest:weights='1 1',\
alimiter=limit=0.891:attack=5:release=60,\
loudnorm=I=-16:TP=-1.5:LRA=11[out]" \
  -map "[out]" -ac 2 -ar 48000 -c:a pcm_s16le "$A/mixed/mix.wav"

# --- sound effects over the mix ---
python3 "$ROOT/tools/build-sfx-bed.py"

ffmpeg -y -loglevel error -i "$A/mixed/mix.wav" -i "$A/mixed/sfx.wav" \
  -filter_complex "[0:a][1:a]amix=inputs=2:duration=first:weights='1 0.55',alimiter=limit=0.891:attack=5:release=60,loudnorm=I=-16:TP=-1.5:LRA=11,apad,atrim=0:166[out]" \
  -map "[out]" -ac 2 -ar 48000 -c:a pcm_s16le "$A/mixed/final-audio.wav"

ffprobe -v error -show_entries format=duration -show_entries stream=codec_name,sample_rate,channels -of default=nw=1 "$A/mixed/final-audio.wav"
echo "AUDIO MIX DONE"
