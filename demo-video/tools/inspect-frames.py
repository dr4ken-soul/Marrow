#!/usr/bin/env python3
"""inspect-frames.py - quantitative review of rendered frames.

For each frame: OCR word boxes (tesseract TSV) are checked for margin violations,
overlaps and minimum type size; the image is checked for blank/corrupt frames;
and text-vs-background contrast is sampled. This is the Tier 1 gate that does
not depend on a human looking at every frame.
"""
import json, os, subprocess, sys
from pathlib import Path
from PIL import Image

MIN_TYPE_PX = 11
MARGIN = 36

def ocr_boxes(path):
    p = subprocess.run(['tesseract', str(path), 'stdout', '--psm', '11', 'tsv'],
                       capture_output=True, text=True)
    boxes = []
    lines = p.stdout.splitlines()
    if not lines:
        return boxes
    header = lines[0].split('\t')
    idx = {name: i for i, name in enumerate(header)}
    for line in lines[1:]:
        cells = line.split('\t')
        if len(cells) < 12: continue
        try:
            text = cells[idx['text']].strip()
            conf = float(cells[idx['conf']])
            x, y, w, h = (int(cells[idx[k]]) for k in ('left', 'top', 'width', 'height'))
        except Exception:
            continue
        if not text or conf < 30 or w < 2 or h < 2: continue
        boxes.append({'text': text, 'conf': conf, 'x': x, 'y': y, 'w': w, 'h': h})
    return boxes

def luminance(rgb):
    r, g, b = [v / 255 for v in rgb[:3]]
    f = lambda c: c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)

# Rectangles occupied by recorded footage: type inside them belongs to the app
# under test, not to the film's own typography.
FOOTAGE = {
    'chk-0.png': [(950, 0, 1920, 1080)], 'chk-120.png': [(950, 0, 1920, 1080)],
    'chk-400.png': [(950, 0, 1920, 1080)],
    'frame-540.png': [(900, 258, 1840, 787)],
    'frame-1200.png': [(430, 268, 1830, 1055)],
    'frame-2100.png': [(700, 262, 1830, 898)],
    'frame-2760.png': [(300, 236, 1620, 936)],
    'frame-3600.png': [(72, 318, 1848, 790)],
    'frame-4500.png': [(72, 620, 1848, 760)],
    'frame-4800.png': [],
}

def in_footage(b):
    name = os.path.basename(CURRENT[0])
    for (x0, y0, x1, y1) in FOOTAGE.get(name, []):
        if b['x'] >= x0 - 6 and b['y'] >= y0 - 6 and b['x'] + b['w'] <= x1 + 6 and b['y'] + b['h'] <= y1 + 6:
            return True
    return False

CURRENT = ['']

def review(path):
    CURRENT[0] = str(path)
    img = Image.open(path).convert('RGB')
    w, h = img.size
    report = {'file': os.path.basename(path), 'size': [w, h], 'issues': [], 'words': 0}
    stat = Image.open(path).convert('L').resize((160, 90))
    px = list(stat.getdata())
    spread = max(px) - min(px)
    mean = sum(px) / len(px)
    report['luma_mean'] = round(mean, 1)
    report['luma_spread'] = spread
    if spread < 12:
        report['issues'].append(f'BLANK OR NEAR-BLANK FRAME (luma spread {spread})')
    boxes = ocr_boxes(path)
    report['words'] = len(boxes)
    if not boxes:
        report['issues'].append('NO LEGIBLE TEXT FOUND')
    for b in boxes:
        if in_footage(b):
            continue
        if b['x'] < MARGIN or b['y'] < MARGIN or b['x'] + b['w'] > w - MARGIN or b['y'] + b['h'] > h - MARGIN:
            report['issues'].append(f"MARGIN BREACH: {b['text']!r} at ({b['x']},{b['y']}) {b['w']}x{b['h']}")
        if b['h'] < MIN_TYPE_PX:
            report['issues'].append(f"TYPE TOO SMALL: {b['text']!r} height {b['h']}px")
    for i in range(len(boxes)):
        for j in range(i + 1, len(boxes)):
            a, b = boxes[i], boxes[j]
            ox = min(a['x'] + a['w'], b['x'] + b['w']) - max(a['x'], b['x'])
            oy = min(a['y'] + a['h'], b['y'] + b['h']) - max(a['y'], b['y'])
            if ox > 4 and oy > 4 and not (in_footage(a) and in_footage(b)):
                report['issues'].append(f"TEXT OVERLAP: {a['text']!r} x {b['text']!r}")
    worst = None
    for b in boxes[:80]:
        if in_footage(b):
            continue
        region = img.crop((b['x'], b['y'], b['x'] + b['w'], b['y'] + b['h']))
        rp = list(region.getdata())
        if not rp: continue
        # Background: median of a ring around the box. Glyph: the pixel inside
        # the box furthest from that background. This is robust for small type,
        # where the box median would be the glyph itself.
        ring = img.crop((max(0, b['x'] - 8), max(0, b['y'] - 8),
                         min(w, b['x'] + b['w'] + 8), min(h, b['y'] + b['h'] + 8)))
        rpx = list(ring.getdata())
        rsorted = sorted(rpx, key=lambda c: luminance(c))
        bg = rsorted[len(rsorted) // 2]
        l_bg = luminance(bg)
        glyph = max(rp, key=lambda c: abs(luminance(c) - l_bg))
        l1, l2 = sorted([luminance(glyph), l_bg], reverse=True)
        ratio = (l1 + 0.05) / (l2 + 0.05)
        if worst is None or ratio < worst[0]:
            worst = (round(ratio, 2), b['text'])
    if worst:
        report['worst_text_contrast'] = worst
        if worst[0] < 3.0:
            report['issues'].append(f"LOW CONTRAST {worst[0]}:1 on {worst[1]!r}")
    return report

if __name__ == '__main__':
    paths = []
    for arg in sys.argv[1:]:
        p = Path(arg)
        if p.is_dir():
            paths += sorted([f for f in p.iterdir() if f.suffix.lower() in ('.png', '.jpg')])
        else:
            paths.append(p)
    reports = [review(p) for p in paths]
    bad = 0
    for r in reports:
        status = 'OK ' if not r['issues'] else 'FAIL'
        print(f"[{status}] {r['file']:24} words={r['words']:3d} luma={r['luma_mean']:5.1f} spread={r['luma_spread']:3d} contrast={r.get('worst_text_contrast')}")
        for issue in r['issues'][:8]:
            print(f"        - {issue}")
        bad += 1 if r['issues'] else 0
    print(f"\n{len(reports) - bad}/{len(reports)} frames clean")
