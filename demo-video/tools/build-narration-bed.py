#!/usr/bin/env python3
"""build-narration-bed.py - place each scene's voice-over at its scene slot."""
import json, subprocess
from pathlib import Path
ROOT = Path('/root/Marrow/demo-video')
VO_OFFSET = 0.35
scenes = json.loads((ROOT / 'assets/audio/scenes.json').read_text())
ROOT.joinpath('assets/audio/mixed').mkdir(parents=True, exist_ok=True)
inputs, filters, labels = [], [], []
for i, s in enumerate(scenes):
    wav = ROOT / f'assets/audio/raw/scene-{s["id"]}.wav'
    delay = int(round((s['startSec'] + VO_OFFSET) * 1000))
    inputs += ['-i', str(wav)]
    filters.append(f'[{i}:a]aresample=48000,aformat=channel_layouts=stereo,adelay={delay}|{delay}[v{i}]')
    labels.append(f'[v{i}]')
filters.append(''.join(labels) + f'amix=inputs={len(scenes)}:duration=longest:normalize=0[out]')
cmd = ['ffmpeg','-y','-loglevel','error', *inputs, '-filter_complex', ';'.join(filters),
       '-map','[out]','-ac','2','-ar','48000','-c:a','pcm_s16le', str(ROOT/'assets/audio/mixed/narration.wav')]
subprocess.run(cmd, check=True)
print('narration bed written')
