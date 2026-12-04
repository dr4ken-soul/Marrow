#!/usr/bin/env node
/**
 * analyse-references.mjs - Linux reference analysis for the Marrow demo.
 *
 * For each video: ffprobe metadata, 1 fps frame extraction, scene-change
 * frames, a tiled contact sheet, per-frame average colour runs, and an audio
 * energy envelope with onset positions.
 *
 *   node demo-video/tools/analyse-references.mjs <videoDir> <outDir>
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const SRC = process.argv[2];
const OUT = path.resolve(process.argv[3]);
const SHEET_FRAMES = 12;

const vids = fs.readdirSync(SRC).filter((f) => /\.(mp4|mov|webm|mkv)$/i.test(f)).sort();
fs.mkdirSync(OUT, { recursive: true });
const manifest = [];

for (const name of vids) {
  const src = path.join(SRC, name);
  const id = name.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9]+/g, '_').slice(0, 44);
  const probe = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-print_format', 'json',
    '-show_format', '-show_streams', src]).toString());
  const v = probe.streams.find((s) => s.codec_type === 'video') || {};
  const a = probe.streams.find((s) => s.codec_type === 'audio');
  const dur = Number(probe.format.duration);
  // VFR files report a nonsense avg_frame_rate (700+); the real rate is
  // nb_frames/duration, with r_frame_rate as the fallback.
  const rRate = (v.r_frame_rate || '30/1').split('/').map(Number);
  const fps = Number.isFinite(Number(v.nb_frames)) && dur > 0
    ? Number(v.nb_frames) / dur
    : (rRate[1] ? rRate[0] / rRate[1] : 30);

  // per-frame average colour
  let colours = [];
  try {
    const rgb = execFileSync('ffmpeg', ['-v', 'error', '-i', src, '-vf', 'scale=1:1:flags=area',
      '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1 << 26 });
    for (let i = 0; i * 3 + 2 < rgb.length; i++) colours.push([rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]]);
  } catch { /* ignore */ }
  const runs = [];
  for (let i = 0; i < colours.length; i += Math.max(1, Math.round(fps / 4))) {
    const [r, g, b] = colours[i];
    const hex = '#' + [r, g, b].map((x) => x.toString(16).padStart(2, '0')).join('');
    const last = runs[runs.length - 1];
    if (last && last.hex === hex) last.end = i; else runs.push({ hex, start: i, end: i });
  }
  const colourRuns = runs.filter((x) => x.end - x.start > fps * 0.25).slice(0, 16)
    .map((x) => `${x.hex} ${(x.start / fps).toFixed(1)}-${(x.end / fps).toFixed(1)}s`);

  // frames: 12 evenly spaced + scene changes
  const SKIP_FRAMES = process.env.SKIP_FRAMES === '1';
  const vdir = path.join(OUT, id);
  fs.rmSync(vdir, { recursive: true, force: true });
  fs.mkdirSync(vdir, { recursive: true });
  const names = [];
  for (let i = 0; i < (SKIP_FRAMES ? 0 : SHEET_FRAMES); i++) {
    const t = ((i + 0.5) / SHEET_FRAMES) * dur;
    const fn = `${String(i).padStart(2, '0')}.jpg`;
    names.push(fn);
    try {
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', t.toFixed(3), '-i', src,
        '-frames:v', '1', '-vf', 'scale=480:-1', '-q:v', '3', path.join(vdir, fn)]);
    } catch { /* ignore */ }
  }
  const COLS = 4, rows = Math.ceil(Math.max(1, names.length) / COLS);
  const sheet = path.join(OUT, `${id}__sheet.jpg`);
  try {
    if (SKIP_FRAMES) throw new Error('frames already extracted');
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '1', '-i', '%02d.jpg',
      '-vf', `scale=480:-1,tile=${COLS}x${rows}`, '-frames:v', '1', '-update', '1', '-q:v', '3', sheet],
      { cwd: vdir });
  } catch { /* ignore */ }

  // scene-change frames (beyond the even sheet)
  const sceneDir = path.join(vdir, 'scenes');
  fs.mkdirSync(sceneDir, { recursive: true });
  let sceneCount = 0;
  try {
    if (SKIP_FRAMES) throw new Error('scenes already extracted');
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', src,
      '-vf', "select='gt(scene,0.28)',scale=480:-1", '-vsync', 'vfr', '-q:v', '3',
      path.join(sceneDir, 's%02d.jpg')]);
    sceneCount = fs.readdirSync(sceneDir).length;
  } catch { /* ignore */ }

  // audio: 1 s RMS envelope + EBU loudness
  let audio = null;
  if (a) {
    const wav = path.join(OUT, `${id}.wav`);
    try {
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', src, '-vn', '-ac', '1', '-ar', '16000', wav]);
      const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', wav, '-af', 'astats=metadata=1:reset=16000',
        '-f', 'null', '-'], { maxBuffer: 1 << 24 }).toString();
      const rms = [...raw.matchAll(/RMS level dB: (-?\d+\.?\d*)/g)].map((m) => Number(m[1]));
      const envelope = [];
      for (let i = 0; i < rms.length; i += 4) envelope.push(Number(rms[i].toFixed(1)));
      // ebur128 writes to stderr, so capture the whole stream.
      const ebur = execFileSync('bash', ['-c',
        `ffmpeg -hide_banner -i ${JSON.stringify(wav)} -af ebur128=peak=true -f null - 2>&1`]).toString();
      const iMatch = [...ebur.matchAll(/I:\s*(-?\d+\.?\d*) LUFS/g)].pop();
      const pMatch = [...ebur.matchAll(/Peak:\s*(-?\d+\.?\d*) dBFS/g)].pop();
      audio = {
        codec: a.codec_name, channels: a.channels, sampleRate: Number(a.sample_rate),
        loudnessI: iMatch ? Number(iMatch[1]) : null,
        truePeak: pMatch ? Number(pMatch[1]) : null,
        envelopeDb: envelope.slice(0, 240),
        windowSec: 4,
      };
    } catch { /* ignore */ }
  }

  manifest.push({ name, id, dur: +dur.toFixed(2), res: `${v.width}x${v.height}`, fps: +fps.toFixed(2),
    audio: a ? `${a.codec_name} ${a.channels}ch` : null, colourRuns, sceneCount, sheet: path.basename(sheet) });
  console.log(`${id}\n   ${v.width}x${v.height} ${dur.toFixed(1)}s ${fps.toFixed(2)}fps audio:${a ? a.codec_name : 'none'}`);
  console.log(`   colour runs: ${colourRuns.join('  ')}`);
  console.log(`   scene cuts: ${sceneCount}`);
  if (audio) console.log(`   loudness: ${audio.loudnessI} LUFS  peak: ${audio.truePeak} dBFS`);
}
fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 2));
console.log(`\nmanifest -> ${path.join(OUT, 'manifest.json')}`);
