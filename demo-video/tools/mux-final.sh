#!/usr/bin/env bash
# mux-final.sh - combine the rendered picture with the mixed soundtrack.
set -eu
ROOT=/root/Marrow/demo-video
cd "$ROOT"
ffmpeg -y -loglevel error \
  -i out/marrow-demo-video.mp4 \
  -i assets/audio/mixed/final-audio.wav \
  -filter_complex "[1:a]apad,atrim=0:166[a]" \
  -map 0:v -map "[a]" \
  -c:v copy -c:a aac -b:a 320k -ar 48000 -ac 2 \
  -movflags +faststart out/Marrow-demo.mp4
ffprobe -v error -show_entries format=duration,size,bit_rate \
  -show_entries stream=codec_name,codec_type,width,height,r_frame_rate,sample_rate,channels \
  -of default=nw=1 out/Marrow-demo.mp4
echo "MUX DONE"
