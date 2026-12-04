import React from 'react';
import { AbsoluteFill, Img, interpolate, OffthreadVideo, staticFile, useCurrentFrame } from 'remotion';
import { C } from '../theme';
import { Panel } from '../components/ui';

const easeOut = (x: number) => 1 - Math.pow(1 - x, 5);
const reveal = (f: number, from: number, len = 18) =>
  interpolate(f, [from, from + len], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: easeOut });

export const Scene5: React.FC = () => {
  const f = useCurrentFrame();
  const claim = reveal(f, 16);
  const panelIn = reveal(f, 30, 24);
  const badge = reveal(f, 120, 14);
  const badgeScale = interpolate(f, [120, 134], [1.22, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: (x) => 1 - Math.pow(1 - x, 3) });
  const badgeRotate = interpolate(f, [120, 138], [-5, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const push = interpolate(f, [30, 780], [1, 1.04], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <AbsoluteFill style={{ background: C.black }}>
      <div style={{
        position: 'absolute', left: 72, top: 140, fontFamily: 'Space Grotesk', fontWeight: 700,
        fontSize: 56, letterSpacing: '-0.025em', color: C.bone, opacity: claim,
        clipPath: `inset(0 ${(1 - claim) * 100}% 0 0)`,
      }}>
        Nothing destructive runs on its own.
      </div>
      <div style={{ position: 'absolute', left: 300, top: 236, width: 1320, height: 700, opacity: panelIn, transform: `scale(${push})`, transformOrigin: '50% 40%' }}>
        <div style={{ position: 'absolute', inset: 0, border: `1px solid ${C.ruleDark}`, overflow: 'hidden' }}>
          <OffthreadVideo
            src={staticFile('footage/guardrail-trap.mp4')}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            trimBefore={240} trimAfter={430} muted
          />
        </div>
        <div style={{
          position: 'absolute', left: 0, top: -4, transform: `scale(${badgeScale}) rotate(${badgeRotate}deg)`,
          opacity: badge, transformOrigin: '0% 50%', background: C.crimson, color: '#090A0C',
          fontFamily: 'IBM Plex Mono', fontWeight: 600, fontSize: 26, letterSpacing: '0.24em',
          padding: '12px 24px',
        }}>
          GUARDRAIL
        </div>
      </div>
      <div style={{
        position: 'absolute', left: 300, top: 966, fontFamily: 'IBM Plex Mono', fontWeight: 600,
        fontSize: 20, letterSpacing: '0.1em', color: C.crimson, opacity: reveal(f, 150),
      }}>
        role=button[name="Void Manifest"] → VOIDS A MANIFEST · 409 GUARDRAIL_APPROVAL_REQUIRED
      </div>
    </AbsoluteFill>
  );
};

const FILES = ['server.ts', 'statechart.scxml', 'spec.ears.md', 'pbt.test.ts', 'plugin.json'];

export const Scene6: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: C.dark }}>
      <div style={{
        position: 'absolute', left: 72, top: 168, fontFamily: 'Space Grotesk', fontWeight: 700,
        fontSize: 56, letterSpacing: '-0.025em', color: C.bone, opacity: reveal(f, 14),
        clipPath: `inset(0 ${(1 - reveal(f, 14)) * 100}% 0 0)`,
      }}>
        A typed server, a statechart, and the tests that prove them.
      </div>
      <Panel x={72} y={318} w={840} h={472} label="GENERATED BUNDLE" ground="dark" style={{ opacity: reveal(f, 26, 20) }}>
        <OffthreadVideo
          src={staticFile('footage/exports.mp4')}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          trimBefore={0} trimAfter={216} muted
        />
      </Panel>
      <Panel x={1008} y={318} w={840} h={472} label="WATCHER TELEMETRY · LIVE /api/crew-events" ground="dark" style={{ opacity: reveal(f, 60, 20) }}>
        <Img src={staticFile('graphics/marrow-watcher-telemetry.png')} style={{ width: '100%', height: '100%', objectFit: 'cover', background: '#07080A' }} />
      </Panel>
      <div style={{ position: 'absolute', left: 72, top: 856, display: 'flex', gap: 40 }}>
        {FILES.map((file, i) => {
          const p = reveal(f, 100 + i * 34, 12);
          return (
            <div key={file} style={{ opacity: p, transform: `translateY(${(1 - p) * 10}px)`, fontFamily: 'IBM Plex Mono', fontWeight: 600, fontSize: 21, letterSpacing: '0.08em', color: C.emerald }}>
              {file}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

const COMMAND = 'kirocrew app install https://github.com/dr4ken-soul/Marrow.git --ref main --subdirectory apps/crew-app';

export const Scene7: React.FC = () => {
  const f = useCurrentFrame();
  const claim = reveal(f, 16, 22);
  const sweep = reveal(f, 210, 26);
  const type = reveal(f, 250, 150);
  const rest = reveal(f, 520);
  return (
    <AbsoluteFill style={{ background: C.dark }}>
      <div style={{ position: 'absolute', left: 72, top: 300, maxWidth: 1500 }}>
        <div style={{ fontFamily: 'Space Grotesk', fontWeight: 700, fontSize: 76, lineHeight: 1.1, letterSpacing: '-0.03em', color: C.bone, opacity: claim, position: 'relative', display: 'inline-block' }}>
          A formal statechart and a typed MCP server for any DOM-only portal.
          <span style={{ position: 'absolute', left: 0, bottom: 6, height: 16, background: 'rgba(63,224,156,0.20)', width: `${sweep * 100}%` }} />
        </div>
        <div style={{ marginTop: 40, fontFamily: 'Inter', fontSize: 34, color: 'rgba(242,239,233,0.80)', opacity: rest }}>
          And a watcher that keeps checking it after the demo.
        </div>
      </div>
      <div style={{
        position: 'absolute', left: 72, top: 620, width: 1776, border: `1px solid ${C.ruleDark}`,
        padding: '28px 32px', opacity: reveal(f, 240),
      }}>
        <div style={{ fontFamily: 'IBM Plex Mono', fontWeight: 600, fontSize: 17, letterSpacing: '0.2em', color: C.amber, marginBottom: 14 }}>
          INSTALL THE CREW APP
        </div>
        <div style={{ fontFamily: 'IBM Plex Mono', fontSize: 26, color: C.bone, whiteSpace: 'nowrap' }}>
          <span style={{ color: C.emerald }}>$ </span>
          {COMMAND.slice(0, Math.floor(type * COMMAND.length))}
          <span style={{ opacity: type < 1 ? 1 : 0 }}>▌</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const Scene8: React.FC = () => {
  const f = useCurrentFrame();
  const mark = reveal(f, 8, 18);
  const links = reveal(f, 26, 14);
  const rest = reveal(f, 40, 14);
  return (
    <AbsoluteFill style={{ background: C.dark }}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 352, display: 'flex', justifyContent: 'center' }}>
        <div style={{ width: 560, height: 1, background: C.ruleDark }} />
      </div>
      <div style={{
        position: 'absolute', left: 0, right: 0, top: 424, textAlign: 'center',
        fontFamily: 'Space Grotesk', fontWeight: 700, fontSize: 132, letterSpacing: '0.3em',
        color: C.bone, opacity: mark, clipPath: `inset(0 ${(1 - mark) * 100}% 0 0)`, paddingLeft: '0.3em',
      }}>
        MARROW
      </div>
      <div style={{
        position: 'absolute', left: 0, right: 0, top: 616, textAlign: 'center',
        fontFamily: 'IBM Plex Mono', fontWeight: 600, fontSize: 26, letterSpacing: '0.14em',
        color: C.emerald, opacity: links,
      }}>
        marrow-iota.vercel.app · github.com/dr4ken-soul/Marrow
      </div>
      <div style={{
        position: 'absolute', left: 0, right: 0, top: 676, textAlign: 'center',
        fontFamily: 'Inter', fontSize: 30, color: 'rgba(242,239,233,0.78)', opacity: rest,
      }}>
        It never approves a guarded action for you.
      </div>
    </AbsoluteFill>
  );
};
