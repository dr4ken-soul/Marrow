import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig, staticFile } from 'remotion';
import { C, Ground, ink, muted, rule, FPS } from '../theme';

const styles: Record<string, React.CSSProperties> = {};

export const FontFaces: React.FC = () => (
  <style>{`
    @font-face { font-family: 'Space Grotesk'; src: url(${staticFile('fonts/SpaceGrotesk-700.woff2')}) format('woff2'); font-weight: 100 900; font-display: block; }
    @font-face { font-family: 'IBM Plex Mono'; src: url(${staticFile('fonts/IBMPlexMono-600.woff2')}) format('woff2'); font-weight: 100 900; font-display: block; }
    @font-face { font-family: 'Inter'; src: url(${staticFile('fonts/Inter-400.woff2')}) format('woff2'); font-weight: 100 900; font-display: block; }
  `}</style>
);

/** The persistent instrument layer: wordmark, telemetry, timecode. */
export const Instrument: React.FC<{ ground: Ground; fade?: number }> = ({ ground, fade = 1 }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const telemetry = telemetryData();
  const seconds = Math.floor(frame / FPS);
  const tc = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
  const pulse = 1 + 0.012 * Math.pow(Math.max(0, 1 - ((frame % 15) / 15)), 4);
  return (
    <AbsoluteFill style={{ opacity: fade, transform: `scale(${pulse})`, transformOrigin: '50% 0%' }}>
      <div
        style={{
          position: 'absolute', top: 0, left: 0, right: 0, height: 104,
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '0 72px', borderBottom: `1px solid ${rule(ground)}`,
        }}
      >
        <div
          style={{
            fontFamily: 'Space Grotesk', fontWeight: 700, fontSize: 30, letterSpacing: '0.26em',
            color: ink(ground), opacity: 0.94,
          }}
        >
          MARROW
        </div>
        <div style={{ display: 'flex', gap: 40, fontFamily: 'IBM Plex Mono', fontWeight: 600, fontSize: 20, letterSpacing: '0.16em' }}>
          <span style={{ color: muted(ground) }}>RUNS <span style={{ color: ink(ground) }}>{telemetry.runs}</span></span>
          <span style={{ color: muted(ground) }}>GUARDED <span style={{ color: C.amber }}>{telemetry.guardedActions}</span></span>
          <span style={{ color: muted(ground) }}>PBT <span style={{ color: C.emerald }}>{telemetry.pbt}</span></span>
          <span style={{ color: muted(ground) }}>{tc}</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

let telemetryCache: { runs: number; guardedActions: number; pendingApprovals: number; pbt: string } | null = null;
export const telemetryData = () => {
  if (!telemetryCache) {
    telemetryCache = { runs: 22, guardedActions: 8, pendingApprovals: 9, pbt: 'VERIFIED' };
  }
  return telemetryCache;
};

/** Caption plate: one sentence at a time, mono, anchored to the bottom left. */
export const CaptionPlate: React.FC<{
  text: string; from: number; to: number; ground: Ground; accent: string;
}> = ({ text, from, to, ground, accent }) => {
  const frame = useCurrentFrame();
  const appear = interpolate(frame, [from, from + 7], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const leave = interpolate(frame, [to - 5, to], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const o = Math.min(appear, leave);
  if (o <= 0.001) return null;
  const isLight = ground === 'light';
  return (
    <div
      style={{
        position: 'absolute', left: 72, bottom: 64, maxWidth: 1180,
        display: 'flex', alignItems: 'stretch', gap: 0,
        background: isLight ? 'rgba(242,239,233,0.96)' : 'rgba(9,10,12,0.94)',
        border: `1px solid ${isLight ? C.ruleLight : C.ruleDark}`,
        opacity: o,
        transform: `translateY(${(1 - appear) * 12}px)`,
      }}
    >
      <div style={{ width: 4, background: accent }} />
      <div
        style={{
          fontFamily: 'IBM Plex Mono', fontWeight: 600, fontSize: 22, lineHeight: 1.35,
          letterSpacing: '0.04em', color: isLight ? C.dark : C.bone, padding: '16px 24px',
          textTransform: 'none',
        }}
      >
        {text}
      </div>
    </div>
  );
};

/** Synthetic cursor that travels and clicks on the beat. */
export const Cursor: React.FC<{
  path: { x: number; y: number }[]; from: number; duration: number; clickAt?: number;
}> = ({ path, from, duration, clickAt }) => {
  const frame = useCurrentFrame();
  const t = Math.max(0, Math.min(1, (frame - from) / duration));
  const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const seg = eased * (path.length - 1);
  const i = Math.min(path.length - 2, Math.floor(seg));
  const f = seg - i;
  const a = path[i];
  const b = path[i + 1] ?? a;
  const x = a.x + (b.x - a.x) * f;
  const y = a.y + (b.y - a.y) * f;
  const clickFrame = from + (clickAt ?? duration);
  const since = frame - clickFrame;
  const ring = since >= 0 && since < 14 ? interpolate(since, [0, 14], [0.2, 1.5], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) : 0;
  const ringOpacity = since >= 0 && since < 14 ? 1 - since / 14 : 0;
  return (
    <div style={{ position: 'absolute', left: x, top: y, pointerEvents: 'none' }}>
      {ring > 0 ? (
        <div
          style={{
            position: 'absolute', left: -13, top: -13, width: 26, height: 26, borderRadius: 13,
            border: `2px solid ${C.emerald}`, transform: `scale(${ring})`, opacity: ringOpacity,
          }}
        />
      ) : null}
      <svg width="26" height="30" viewBox="0 0 26 30" style={{ filter: 'drop-shadow(0 2px 6px rgba(0,0,0,0.55))' }}>
        <path d="M2 2 L2 24 L8.5 18 L12.5 27 L16.5 25 L12.5 16.5 L21 16 Z" fill="#F2EFE9" stroke="#090A0C" strokeWidth="1.4" />
      </svg>
    </div>
  );
};

/** Deterministic film grain plus a soft vignette. */
export const Grain: React.FC = () => {
  const frame = useCurrentFrame();
  const dx = (frame * 37) % 256;
  const dy = (frame * 53) % 256;
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <AbsoluteFill
        style={{
          backgroundImage: `url(${staticFile('graphics/grain.png')})`,
          backgroundRepeat: 'repeat',
          backgroundPosition: `${dx}px ${dy}px`,
          opacity: 0.055,
          mixBlendMode: 'overlay',
        }}
      />
      <AbsoluteFill
        style={{
          background: 'radial-gradient(120% 90% at 50% 45%, rgba(0,0,0,0) 42%, rgba(0,0,0,0.55) 100%)',
          opacity: 0.5,
        }}
      />
    </AbsoluteFill>
  );
};

/** Hairline-framed panel wrapper used for every captured surface. */
export const Panel: React.FC<{
  x: number; y: number; w: number; h: number; label?: string; ground?: Ground; children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ x, y, w, h, label, ground = 'dark', children, style }) => (
  <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, border: `1px solid ${rule(ground)}`, overflow: 'hidden', ...style }}>
    {children}
    {label ? (
      <div
        style={{
          position: 'absolute', left: 0, top: -34, fontFamily: 'IBM Plex Mono', fontWeight: 600,
          fontSize: 18, letterSpacing: '0.18em', color: muted(ground),
        }}
      >
        {label}
      </div>
    ) : null}
  </div>
);
