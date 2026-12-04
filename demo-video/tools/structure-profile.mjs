#!/usr/bin/env node
/**
 * structure-profile.mjs - per-second structure profile of a reference video.
 *
 * Metrics per second: mean luminance, mean saturation, edge density (cuts and
 * type), and a "text-likeness" score from high-frequency horizontal runs.
 * This yields an act map (ground changes, density changes, quiet beats) without
 * needing to watch the footage.
 *
 *   node demo-video/tools/structure-profile.mjs <video> <out.json>
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const video = process.argv[2];
const outFile = process.argv[3];
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'prof-'));

const probe = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-print_format', 'json',
  '-show_format', '-show_streams', video]).toString());
const dur = Number(probe.format.duration);
const v = probe.streams.find((s) => s.codec_type === 'video');
const rRate = (v.r_frame_rate || '30/1').split('/').map(Number);
const fps = Number.isFinite(Number(v.nb_frames)) && dur > 0 ? Number(v.nb_frames) / dur : rRate[0] / rRate[1];

// 1 fps frames, small, for colour and edge metrics
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', video, '-vf', 'fps=1,scale=320:-2',
  '-f', 'image2', path.join(tmp, 'f%04d.png')]);
const frames = fs.readdirSync(tmp).filter((f) => f.endsWith('.png')).sort();

const readPgm = (file) => {
  // decode via ffmpeg to raw gray to avoid image parsing
  const buf = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-vf', 'scale=160:90', '-f', 'rawvideo',
    '-pix_fmt', 'gray', '-']);
  const px = [];
  for (let i = 0; i < buf.length; i++) px.push(buf[i]);
  return px;
};

const profile = [];
for (const [idx, name] of frames.entries()) {
  const file = path.join(tmp, name);
  const gray = readPgm(file);
  let sum = 0;
  for (const g of gray) sum += g;
  const lum = sum / gray.length;
  // edge density: mean absolute horizontal difference
  let edge = 0;
  for (let y = 0; y < 90; y++) {
    for (let x = 1; x < 160; x++) {
      edge += Math.abs(gray[y * 160 + x] - gray[y * 160 + x - 1]);
    }
  }
  edge /= (90 * 159);
  // text-likeness: proportion of strongly contrasted horizontal runs (type edges)
  let textRuns = 0;
  for (let y = 0; y < 90; y += 2) {
    let run = 0;
    for (let x = 1; x < 160; x++) {
      const d = Math.abs(gray[y * 160 + x] - gray[y * 160 + x - 1]);
      if (d > 42) { run += 1; } else { if (run >= 3 && run <= 40) textRuns += 1; run = 0; }
    }
  }
  profile.push({ t: +idx.toFixed(2), lum: +lum.toFixed(1), edge: +edge.toFixed(2), text: textRuns });
}
fs.rmSync(tmp, { recursive: true, force: true });

// act map: segment on ground (luminance) shifts and density shifts
const acts = [];
let start = profile[0];
let lastLum = profile[0]?.lum ?? 0;
for (const p of profile) {
  const groundShift = Math.abs(p.lum - lastLum) > 28;
  if (groundShift && p.t - start.t >= 3) {
    acts.push({ from: start.t, to: p.t, kind: 'ground-shift', lumFrom: lastLum, lumTo: p.lum });
    start = p;
  }
  lastLum = p.lum;
}
acts.push({ from: start.t, to: profile[profile.length - 1]?.t ?? dur, kind: 'act' });
const quiet = profile.filter((p) => p.edge < 6).map((p) => p.t);
const dense = profile.filter((p) => p.edge > 26).map((p) => p.t);
const result = { file: path.basename(video), dur: +dur.toFixed(2), fps: +fps.toFixed(2), acts, profile,
  quietSeconds: quiet.length, denseSeconds: dense.length };
fs.writeFileSync(outFile, JSON.stringify(result));
console.log(`${path.basename(video)}  ${dur.toFixed(1)}s  acts=${acts.length}  quiet=${quiet.length}s  dense=${dense.length}s`);
for (const a of acts) console.log(`   ${a.from}-${a.to}s  ${a.kind}  lum ${a.lumFrom ?? ''}->${a.lumTo ?? ''}`);
