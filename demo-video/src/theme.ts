export const FPS = 30;
export const WIDTH = 1920;
export const HEIGHT = 1080;
export const DURATION = 4980; // 166 s

export const C = {
  dark: '#090A0C',
  light: '#F2EFE9',
  black: '#050608',
  amber: '#F5B749',
  emerald: '#3FE09C',
  crimson: '#FF4D5A',
  bone: '#F2EFE9',
  ruleDark: '#2A2F36',
  ruleLight: '#D9D3C8',
  mutedDark: '#8A9199',
  mutedLight: '#5A6068',
} as const;

export type Ground = 'dark' | 'light' | 'black';

export const ink = (g: Ground) => (g === 'light' ? C.dark : C.bone);
export const muted = (g: Ground) => (g === 'light' ? C.mutedLight : C.mutedDark);
export const rule = (g: Ground) => (g === 'light' ? C.ruleLight : C.ruleDark);

export const accentFor = (a: string) =>
  a === 'amber' ? C.amber : a === 'emerald' ? C.emerald : a === 'crimson' ? C.crimson : C.bone;

export const SCENES = [
  { id: 1, startSec: 0, endSec: 16, ground: 'light' as Ground, accent: 'amber' },
  { id: 2, startSec: 16, endSec: 36, ground: 'dark' as Ground, accent: 'amber' },
  { id: 3, startSec: 36, endSec: 58, ground: 'dark' as Ground, accent: 'emerald' },
  { id: 4, startSec: 58, endSec: 82, ground: 'dark' as Ground, accent: 'emerald' },
  { id: 5, startSec: 82, endSec: 108, ground: 'black' as Ground, accent: 'crimson' },
  { id: 6, startSec: 108, endSec: 132, ground: 'dark' as Ground, accent: 'emerald' },
  { id: 7, startSec: 132, endSec: 156, ground: 'dark' as Ground, accent: 'emerald' },
  { id: 8, startSec: 156, endSec: 166, ground: 'dark' as Ground, accent: 'bone' },
];

export const sceneFrame = (s: { startSec: number; endSec: number }) => ({
  from: s.startSec * FPS,
  durationInFrames: (s.endSec - s.startSec) * FPS,
});

/** Ease used for every reveal: out-quint, fast out, long settle. */
export const OUT = [0.22, 1, 0.36, 1] as const;
export const IN_OUT = [0.65, 0, 0.35, 1] as const;

/** Bar / beat helpers for the 120 BPM grid (60 frames per bar, 15 per beat). */
export const beat = (n: number) => n * 15;
export const bar = (n: number) => n * 60;
