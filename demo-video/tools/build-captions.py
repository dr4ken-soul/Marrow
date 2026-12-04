#!/usr/bin/env python3
"""build-captions.py - derive frame-exact caption timings from the rendered voice-over.

Piper inserts a pause at every sentence boundary, so ffmpeg's silencedetect gives
the true sentence boundaries. The narration text is split on sentence punctuation
and matched to the detected segments.
"""
import json, re, subprocess, sys
from pathlib import Path

ROOT = Path('/root/Marrow/demo-video')
FPS = 30
narration = json.loads((ROOT / 'assets/audio/narration.json').read_text())
scenes = json.loads((ROOT / 'assets/audio/scenes.json').read_text())

def silences(wav):
    out = subprocess.run(['ffmpeg', '-hide_banner', '-i', str(wav), '-af',
                          'silencedetect=noise=-28dB:d=0.10', '-f', 'null', '-'],
                         capture_output=True, text=True).stderr
    starts = [float(m) for m in re.findall(r'silence_start: ([\d.]+)', out)]
    ends = [float(m) for m in re.findall(r'silence_end: ([\d.]+)', out)]
    return list(zip(starts, ends))

def split_sentences(text):
    parts = re.split(r'(?<=[.?!])\s+', text.strip())
    return [p.strip() for p in parts if p.strip()]

captions = []
for sid, text in narration.items():
    wav = ROOT / f'assets/audio/raw/scene-{sid}.wav'
    dur = float(subprocess.check_output(
        ['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(wav)]).decode().strip())
    sents = split_sentences(text)
    sil = silences(wav)
    # Build segment boundaries: speech starts at 0, each silence ends the previous
    # sentence and starts the next.
    # Sentence pauses are the long silences; intra-sentence commas are short.
    long_gaps = [(s, e) for s, e in sil if (e - s) >= 0.24 and e < dur - 0.05]
    if len(long_gaps) + 1 == len(sents):
        bounds = [0.0] + [e for _, e in long_gaps] + [dur]
    else:
        # Fall back to a proportional split by word count.
        counts = [len(s.split()) for s in sents]
        total = sum(counts)
        bounds = [0.0]
        acc = 0
        for c in counts[:-1]:
            acc += c
            bounds.append(dur * acc / total)
        bounds.append(dur)
    for i, sentence in enumerate(sents):
        start, end = bounds[i], bounds[i + 1]
        # On-screen spelling: the voice says acronyms letter by letter, the
        # caption shows them as normal typography.
        display = sentence
        for spoken, shown in (('A P I', 'API'), ('D O M', 'DOM'), ('S C X M L', 'SCXML'),
                              ('M C P', 'MCP'), ('E A R S', 'EARS'), ('four-oh-nine', '409')):
            display = display.replace(spoken, shown)
        captions.append({
            'scene': int(sid), 'index': i, 'text': sentence, 'display': display,
            'startSec': round(start, 3), 'endSec': round(end, 3),
            'startFrame': round(start * FPS), 'endFrame': round(end * FPS),
        })

(ROOT / 'assets/audio/captions.json').write_text(json.dumps(captions, indent=2))
for c in captions:
    print(f"s{c['scene']}  {c['startSec']:6.2f}-{c['endSec']:6.2f}s  {c['text'][:72]}")
print(f"\n{len(captions)} caption segments")
