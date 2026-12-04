#!/usr/bin/env python3
"""make-sfx.py - synthesise the film's sound effects. All original, no samples."""
import numpy as np, subprocess, os
SR = 48000
OUT = '/root/Marrow/demo-video/assets/audio/sfx'
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(20261204)

def write(name, x):
    x = np.clip(x, -1, 1)
    p = subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','f32le','-ac','1','-ar',str(SR),'-i','-',
                          '-c:a','pcm_s16le', f'{OUT}/{name}.wav'], stdin=subprocess.PIPE)
    p.communicate(x.astype('<f4').tobytes())

def tick(dur=0.05, f=1500, decay=90, noise=0.35, amp=0.5):
    t = np.arange(int(SR*dur))/SR
    env = np.exp(-decay*t)
    body = (np.sin(2*np.pi*f*t) + 0.5*np.sin(2*np.pi*f*2.02*t)) * env
    n = rng.normal(0, 1, len(t)) * np.exp(-decay*3*t) * noise
    return (body*0.7 + n) * amp

def impact(dur=0.9):
    t = np.arange(int(SR*dur))/SR
    f = 95*np.exp(-3.2*t) + 42
    body = np.sin(2*np.pi*np.cumsum(f)/SR) * np.exp(-4.0*t)
    n = rng.normal(0, 1, len(t)) * np.exp(-26*t) * 0.25
    return (body + n) * 0.72

write('ui-tick', tick())
write('field-click', tick(dur=0.035, f=2300, decay=120, noise=0.2, amp=0.38))
write('impact', impact())
print('sfx written:', sorted(os.listdir(OUT)))
