#!/usr/bin/env python3
"""build-narration-script.py - final narration script with scene divisions and timings."""
import json
from pathlib import Path
ROOT = Path('/root/Marrow/demo-video')
VO_OFFSET = 0.35
nar = json.loads((ROOT / 'assets/audio/narration.json').read_text())
caps = json.loads((ROOT / 'assets/audio/captions.json').read_text())
scenes = json.loads((ROOT / 'assets/audio/scenes.json').read_text())
lines = ['# MARROW — final narration script', '',
         'British English, one narrator, generated with Piper (public-domain British voice).',
         f'Each scene\'s voice-over starts **{VO_OFFSET:.2f} s** after the scene cut.', '']
for s in scenes:
    sid = s['id']
    segs = [c for c in caps if c['scene'] == sid]
    dur = s['endSec'] - s['startSec']
    lines += [f"## Scene {sid} — {s['name']}",
              f"`{int(s['startSec']//60)}:{int(s['startSec']%60):02d}` - `{int(s['endSec']//60)}:{int(s['endSec']%60):02d}` ({dur} s, ground: {s['ground']}, accent: {s['accent']})", '']
    for c in segs:
        abs_start = s['startSec'] + VO_OFFSET + c['startSec']
        abs_end = s['startSec'] + VO_OFFSET + c['endSec']
        spoken = c['text']
        shown = c.get('display', c['text'])
        suffix = '' if shown == spoken else f"  _(on screen: \"{shown}\")_"
        lines.append(f"- **{abs_start:6.2f}s - {abs_end:6.2f}s**  {spoken}{suffix}")
    lines += ['', f"> Full scene text: {nar[str(sid)]}", '']
(ROOT / 'assets/audio/narration-script.md').write_text("\n".join(lines))
print('narration script written')
