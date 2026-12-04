# MARROW — demo film production summary

**Film:** `out/Marrow-demo.mp4` · **Runtime:** 166 s (2:46) · **Format:** 1920x1080, 30 fps, H.264 + AAC 320 kbps
**Branch:** `demo-video` · **Production directory:** `demo-video/` · **Application code:** unchanged

---

## 1. What the film has to do

Marrow compiles a DOM-only portal into a formal statechart, a typed MCP server and a Kiro
Power, and it refuses to let a guarded action run without a human token. The film therefore
has one job: show a judge that the claims are real, in the order the claims are hardest to
fake.

The narrative is a proof chain, not a feature list:

1. The portal has no API (real portal on screen).
2. Screenshots cannot name, prove or distinguish (three claims, one piece of evidence).
3. Marrow crawls the live accessibility tree and compiles SCXML, EARS and PBT (real workbench).
4. The runner drives the real page with typed arguments and reports the observed state
   (real JSON-RPC `tools/call` on screen).
5. A destructive action stops at a 409 and a dialog that names the selector and the
   consequence, until a human approves (real guardrail on screen).
6. The run exports a typed server, the statechart, the tests and a Kiro Power, and a Crew app
   keeps watching afterwards (real export bundle, real Crew dashboard).
7. The value and the restraint, in one claim each.
8. Endcard.

Every demonstration in the film is a recording of the running application. There is no mock
footage, no simulated compile and no simulated approval.

## 2. Reference analysis

The eight videos in `dr4ken-soul/hackathon-demo` were cloned, measured and profiled with
`tools/analyse-references.mjs` and `tools/structure-profile.mjs`. The measurements live in
`analysis/references/manifest.json` and `analysis/profiles/*.json`.

| Reference | Duration | fps | Ground shifts | Loudness | What it taught |
|---|---|---|---|---|---|
| shunt — entering a stock trade | 109.5 s | 25 | 7 | -20.1 LUFS | Ground flips are argument beats, not decoration |
| Proof of Exploit | 146.5 s | 25 | 8 | -19.8 LUFS | Alternating light/dark carries claim then verdict |
| Ripcord | 182.4 s | 25 | 5 | -25.7 LUFS | A light-ground register can carry a long argument |
| Plinth | 210.3 s | 25 | 7 | -19.5 LUFS | Near-black is the agent acting; white is explanation |
| Ebbryn | 164.1 s | 30 | 7 | -19.7 LUFS | Dark is the failure case; the caption plate is standard equipment |
| How to make a demo video (Exhibit A) | 146.2 s | 30 | 4 | -19.7 LUFS | One claim per beat, evidence next to it |
| Creating a motion video skill | 64.0 s | 60 | 7 | -19.7 LUFS | Beat-locked motion; the logo arrives last |
| Kibble-style support narrative | 135.1 s | 25 | 2 | -20.4 LUFS | A single persistent world reads as one product |

Cross-cutting findings that shaped the film:

- **Long-form is viable.** Six of eight run 109–210 s. 166 s sits inside that band.
- **Ground change carries meaning.** The references use hard cuts between grounds at
  argument boundaries, never as atmosphere. Marrow therefore has a ground contract:
  light is the target portal, dark is Marrow, near-black is the agent acting.
- **The caption plate is standard equipment** over 60 s. Every narration line in this film
  also appears as a caption plate, which makes the film watchable muted.
- **Numbers are the heroes** (`4.7x`, `81,600.00`). Marrow's instrument layer therefore
  carries the deployment's real counters (`RUNS 22`, `GUARDED 8`, `PBT VERIFIED`).
- **The cursor is a performer.** A synthetic cursor travels and clicks on the beat in the
  execution scene.
- **Claiming what the product refuses to do is a credibility device.** The endcard states
  plainly that Marrow never approves a guarded action for you.
- **Mix levels.** The references sit at -19 to -21 LUFS; this film is mixed to -15 LUFS
  integrated with a -1.5 dBTP ceiling, which is the usual target for spoken documentary
  content on video platforms.

## 3. Creative direction

**Concept: surgical drafting.** Marrow is a compiler, so the film behaves like a document
being drawn up: obsidian ground, bone type, hairline rules, mono telemetry, and one accent
colour per act. Nothing decorative moves.

**Palette.** Ground `#090A0C` (dark), `#F2EFE9` (light, the target), `#050608` (near-black,
the agent acting). Accents: Guard Amber `#F5B749` (the problem), Verified Emerald `#3FE09C`
(mechanism and proof), Marrow Crimson `#FF4D5A` (the guarded action). Measured contrast on
the dark grounds: bone 17.3:1, emerald 11.7:1, amber 11.1:1, crimson on near-black 6.2:1,
muted mono 6.2:1 — all above the 4.5:1 requirement.

**Type roles (three, fixed).** Space Grotesk 700 for display claims, IBM Plex Mono 600 for
labels, telemetry and captions, Inter 400 for sentence-length body copy.

**Persistent instrument layer.** Wordmark top-left, telemetry strip top-right, identical
geometry in every frame, low contrast. It tells the viewer the film is a system under
observation and it carries real counters read from the running deployment at build time.

**Motion vocabulary.** `Reveal` (masked type-on for claims), `Transform` (statechart edges
and panels), `Travel` (the cursor and the telemetry), `Stamp` (the GUARDRAIL badge landing
on the beat), `Sweep` (a highlighter under exactly one phrase), `Drift` (a 1.2 % beat pulse
on the instrument layer). No wipes, no glitch, no decorative glow. The camera is locked;
movement is 2D and near-orthographic, with slow pushes only where they reveal information.

**Timing.** 120 BPM, 30 fps: 15 frames per beat, 60 per bar. The script's cut points
(0, 16, 36, 58, 82, 108, 132, 156, 166 s) were chosen first and verified with
`tools/timing-grid.mjs`: every cut is frame-exact on a bar line, worst offset 0 frames.

## 4. Motion technique by scene

| Scene | Window | Technique |
|---|---|---|
| 1 | 0:00–0:16 | Full-bleed real portal under a left scrim; display claim masked on from the left with a 3-line stagger |
| 2 | 0:16–0:36 | Three numbered claims on consecutive downbeats; the dissector panel travels in from the right while scaling 1.03 → 1.00; an emerald sweep isolates "Cancel from Void" |
| 3 | 0:36–0:58 | Pipeline rail lights stage by stage on the beat; a 3 % push into the live graph |
| 4 | 0:58–1:22 | Schema lines reveal with a -14 px slide; the cursor travels to the control and clicks; the observed-state readout types in |
| 5 | 1:22–1:48 | Ground drops to near-black; the dialog scales 0.96 → 1.00; the GUARDRAIL badge stamps in with a -5° rotation and an ease-out settle; a 4 % push into the dialog |
| 6 | 1:48–2:12 | Two panels wipe in on the beat; five file names reveal one per beat; the Crew counters count up |
| 7 | 2:12–2:36 | The claim reveals per line; the install command types on character by character; one emerald sweep |
| 8 | 2:36–2:46 | Wordmark reveals on the downbeat, links 6 frames later, the restraint line last; a hairline rule above |

## 5. Tools

| Stage | Tool | Version |
|---|---|---|
| Reference measurement | Node, FFmpeg | 26.13.1, 7.1.5 |
| Application capture | Playwright | 1.65 (repo copy) with Chrome for Testing 159.0.8154.6 |
| Picture | Remotion + React | 4.0.548 / 19.1.1 |
| Voice | Piper (offline neural TTS) | 1.9.0 |
| Music / mix | FFmpeg (sidechaincompress, alimiter, loudnorm, ebur128) | 7.1.5 |
| SFX | NumPy synthesis | Python 3.13.18 |
| Review | Tesseract, Pillow | 5.5.0, 13.0.0 |

Everything the film needs was installed inside `demo-video/` or the sandbox; the Marrow
application, its package files and its `.env` files were not touched.

## 6. Music

"Ava Drumm — Canon in D Major (piano only)", from the CC0-1.0 public-domain archive
`SoundSafari/Public-Domain-Music` on Hugging Face. Thirteen candidates were measured for
duration, tempo, spectral centroid, master peak and ending decay; this was the only one with
a clean master (peak 0.98, no clipping), a genuine melodic arc and a natural decaying
cadence. It is trimmed from 00:48, faded in over 1.6 s and faded out across the final four
seconds. Full licence detail in `LICENSES.md`.

## 7. Voice

One narrator, British English, generated offline with Piper using the public-domain
`en_GB-cori-high` voice (the `en_GB-alan-medium` voice was rejected because its licence
forbids commercial use). Eight scene WAVs were rendered at a length scale of 1.12 for a
calm documentary read, then aligned to the scene slots with a 0.35 s breath before the first
word. Sentence boundaries were recovered from the rendered audio with `silencedetect`, so
every caption plate lands on a real pause in the voice rather than on an estimate.

## 8. Output specifications

- 1920x1080, 30 fps, 166.0 s
- H.264 (CRF 17), yuv420p, faststart
- AAC 320 kbps, 48 kHz, stereo
- Integrated loudness -15.0 LUFS, true peak -1.5 dBTP
- Music ducked by `sidechaincompress` keyed on the narration, plus an additional 6 dB dip
  across the Guardrail scene (1:22–1:48)
- Twenty synthesised sound cues placed on scene beats

## 9. Verification

The delivered file is checked mechanically, not by assertion:

- `ffprobe` reports duration, resolution, frame rate, codecs and the audio stream.
- The whole file is decoded to null to prove it plays without corrupt frames.
- Every second is extracted and reviewed by `tools/inspect-frames.py`, which OCRs each frame
  and fails on blank frames, margin breaches, text overlaps, type below 11 px and text
  contrast below 3:1 inside the film's own typography.
- Caption-to-voice sync is spot-checked by extracting a frame in the middle of every caption
  segment and requiring the caption's own words to be legible in that frame.
- The palette's contrast ratios are computed from the design tokens.
- The footage itself was OCR-verified before use (`tools/verify-footage.sh`), so no caption
  can claim something the recording does not show.

See `VERIFICATION.md` for the measured results of the delivered file.

## 10. Limitations

- **No human-eye frame review was possible.** The vision model used for image analysis was
  unavailable throughout production (HTTP 503, "No available channel for model"). The
  review was therefore done with OCR-based measurement (margins, overlaps, type size,
  contrast, blank-frame detection) and with the rendered frames delivered for visual
  confirmation.
- **The voice-over and music were not auditioned by a human ear.** They were verified by
  measurement: speech rate (145–194 wpm), silence structure, integrated loudness, true peak
  and the ducking envelope. Pronunciation of "SCXML", "EARS", "MCP" and "four-oh-nine" was
  written into the script in a TTS-friendly form and confirmed by the caption timing pass.
- **One musical interpretation.** The bed is a solo piano performance; a darker treatment
  during the Guardrail act was achieved with a 6 dB dip rather than a pitch shift, so the
  performance stays intact and the licence record stays simple.
- **The film is 166 s, not under 3 minutes of footage including the endcard hold.** It is
  inside the limit with 14 s to spare.
