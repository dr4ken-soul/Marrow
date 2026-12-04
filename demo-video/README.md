# Marrow demo film — production source

Everything needed to re-render the Marrow hackathon demo video lives in this directory.
The Marrow application itself is untouched: this folder has its own dependencies, its own
assets and its own build.

- **Final video:** `out/Marrow-demo.mp4`
- **Storyboard and direction:** `STORYBOARD.md`
- **Production summary:** `PRODUCTION-SUMMARY.md`
- **Licence record for every third-party asset:** `LICENSES.md`
- **Narration script with scene timings:** `assets/audio/narration-script.md`

---

## Tool versions used

| Tool | Version | Notes |
|---|---|---|
| Node.js | v26.13.1 | |
| npm | 11.20.0 | installs `demo-video/` dependencies only |
| FFmpeg / FFprobe | 7.1.5 | mixing, muxing, frame extraction, QC |
| Remotion | 4.0.548 | `@remotion/cli` 4.0.548, React 19.1.1 |
| Chrome for Testing | 159.0.8154.6 | `/opt/playwright/chromium-1255/chrome-linux64/chrome` (render + capture) |
| Piper | 1.9.0 | offline neural TTS, public-domain British voice |
| Tesseract | 5.5.0 | used by the automated frame review |
| Python | 3.13.18 | NumPy for SFX synthesis, Pillow 13.0.0 for frame inspection |
| Playwright | 1.65 (repo copy) | records the real application footage |

## Layout

```
demo-video/
  src/                 Remotion source: theme, instrument layer, captions, cursor, grain, 8 scenes
  assets/
    footage/           real screen recordings of the Marrow app (mp4)
    graphics/          grain tile, Kiro Crew dashboard captures
    fonts/             Space Grotesk, IBM Plex Mono, Inter (OFL 1.1)
    audio/
      narration.json   the narration, one entry per scene
      narration-script.md  final script with absolute timings
      raw/             raw Piper output, one wav per scene
      mixed/           narration bed, music bed, SFX bed, final mix
      music/           the licensed music bed
      sfx/             synthesised effects
      captions.json    frame-exact caption schedule
    telemetry.json     counters read from the running deployment at build time
  tools/               every production script (see below)
  analysis/            reference measurements, render logs
  out/                 the rendered film, stills and extracted frames
```

## Reproducing the film

### 1. Dependencies

```bash
cd demo-video
npm install
```

### 2. Application footage (optional, only if `assets/footage/` is empty)

The footage is real recordings of the running app. Start the app, then:

```bash
cd /root/Marrow && bash scripts/dev-start.sh
node demo-video/tools/capture-footage.mjs   # hero, specimen, workbench, runner, guardrail, exports
node demo-video/tools/capture-specimen.mjs  # specimen wizard (re-run if the clip is empty)
node demo-video/tools/capture-hero.mjs      # hero dissector, all six state pills
node demo-video/tools/capture-runner2.mjs   # live JSON-RPC tools/call
```

Each clip is converted to H.264 with:

```bash
for f in demo-video/assets/footage/*.webm; do
  ffmpeg -y -i "$f" -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -r 30 "${f%.webm}.mp4"
done
```

### 3. Voice-over

```bash
bash tools/generate-vo.sh          # Piper -> assets/audio/raw/scene-N.wav
python3 tools/build-captions.py   # silence detection -> assets/audio/captions.json
python3 tools/build-narration-script.py
```

### 4. Music and sound

```bash
bash tools/setup-assets.sh         # fonts, music copy, grain, telemetry
bash tools/mix-audio.sh            # SFX synthesis, narration bed, music bed, mix
```

### 5. Render

The film is 4 980 frames at 30 fps (166 s). The sandbox has a single CPU core, so the render
is split into scene-sized chunks that can be resumed after a restart:

```bash
bash tools/render-chunks.sh        # writes out/chunks/chunk-1..8.mp4
cat out/chunks/chunk-*.mp4 > /dev/null
ffmpeg -y -f concat -safe 0 -i <(printf "file '%s'\n" out/chunks/chunk-*.mp4)   -c copy out/marrow-demo-video.mp4
```

Single-pass render (faster on a multi-core machine):

```bash
npx remotion render src/index.ts MarrowDemo out/marrow-demo-video.mp4   --codec=h264 --crf=17 --concurrency=4   --offthreadvideo-cache-size-in-bytes=402653184   --browser-executable=/opt/playwright/chromium-1255/chrome-linux64/chrome
```

### 6. Mux and QC

```bash
bash tools/mux-final.sh    # -> out/Marrow-demo.mp4 (H.264 + AAC 320 kbps)
bash tools/qc-final.sh     # ffprobe, full decode, loudness, frame review, caption sync
```

## Scripts

| Script | Purpose |
|---|---|
| `tools/analyse-references.mjs` | measures every reference video (metadata, colour runs, scene cuts, contact sheets) |
| `tools/structure-profile.mjs` | per-second luminance/edge/text profile used to build the act maps |
| `tools/timing-grid.mjs` | frame/beat/bar maths for the 120 BPM grid |
| `tools/capture-*.mjs` | Playwright recorders for the real application footage |
| `tools/verify-footage.sh` | OCR every captured clip so captions can be asserted against real frames |
| `tools/generate-vo.sh` | Piper narration render |
| `tools/build-captions.py` | silence detection -> frame-exact caption schedule |
| `tools/make-sfx.py` | synthesises the sound effects |
| `tools/build-narration-bed.py`, `tools/build-sfx-bed.py` | timeline placement |
| `tools/mix-audio.sh` | ducking, limiting, loudness normalisation |
| `tools/inspect-frames.py` | automated frame review (margins, overlaps, type size, contrast) |
| `tools/qc-final.sh` | the delivered-file gate |

## Timing grid

```bash
node tools/timing-grid.mjs --seconds 166 --fps 30 --bpm 120 --cuts 0,16,36,58,82,108,132,156,166
```

Every cut lands exactly on a bar line (worst offset 0 frames).
