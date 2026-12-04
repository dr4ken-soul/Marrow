#!/usr/bin/env python3
"""build-sfx-bed.py - place the synthesised effects on the film timeline."""
import subprocess
from pathlib import Path
ROOT = Path('/root/Marrow/demo-video')
SFX = ROOT / 'assets/audio/sfx'
OUT = ROOT / 'assets/audio/mixed/sfx.wav'
# (file, time in seconds, gain)
CUES = [
    ('ui-tick', 0.73, 0.55), ('ui-tick', 1.13, 0.40),
    ('ui-tick', 17.0, 0.50), ('ui-tick', 21.0, 0.50), ('ui-tick', 25.0, 0.50),
    ('ui-tick', 38.0, 0.45), ('ui-tick', 41.0, 0.45), ('ui-tick', 44.0, 0.45), ('ui-tick', 47.0, 0.50),
    ('field-click', 59.0, 0.45), ('field-click', 60.5, 0.40), ('field-click', 62.33, 0.55),
    ('impact', 86.0, 0.85), ('field-click', 90.0, 0.55),
    ('ui-tick', 111.3, 0.40), ('ui-tick', 112.5, 0.40), ('ui-tick', 113.6, 0.40),
    ('ui-tick', 114.7, 0.40), ('ui-tick', 115.9, 0.45),
    ('ui-tick', 140.3, 0.35),
]
inputs, filters, labels = [], [], []
for i, (name, t, gain) in enumerate(CUES):
    inputs += ['-i', str(SFX / f'{name}.wav')]
    delay = int(round(t * 1000))
    filters.append(f'[{i}:a]adelay={delay}|{delay},volume={gain}[s{i}]')
    labels.append(f'[s{i}]')
filters.append(''.join(labels) + f'amix=inputs={len(CUES)}:duration=longest:normalize=0[out]')
cmd = ['ffmpeg','-y','-loglevel','error', *inputs, '-filter_complex', ';'.join(filters),
       '-map','[out]','-ac','2','-ar','48000','-c:a','pcm_s16le', str(OUT)]
subprocess.run(cmd, check=True)
print(f'{len(CUES)} sfx cues placed')
