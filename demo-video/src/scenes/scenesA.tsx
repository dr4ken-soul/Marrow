import React from 'react';
import { AbsoluteFill, interpolate, OffthreadVideo, staticFile, useCurrentFrame } from 'remotion';
import { C, OUT, Ground, ink, muted, rule } from '../theme';
import { Cursor, Panel } from '../components/ui';

const reveal = (f: number, from: number, len = 18) =>
  interpolate(f, [from, from + len], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EasingOut });

const EasingOut = (x: number) => 1 - Math.pow(1 - x, 5);

export const Scene1: React.FC = () => {
  const f = useCurrentFrame();
  const label = reveal(f, 12);
  const line1 = reveal(f, 22);
  const line2 = reveal(f, 34);
  return (
    <AbsoluteFill style={{ background: C.light }}>
      <OffthreadVideo
        src={staticFile('footage/specimen-wizard.mp4')}
        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        trimBefore={0} trimAfter={330} muted
      />
      <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(9,10,12,0.97) 0%, rgba(9,10,12,0.93) 34%, rgba(9,10,12,0.35) 66%, rgba(9,10,12,0.12) 100%)' }} />
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(9,10,12,0.88) 0%, rgba(9,10,12,0) 180px)' }} />
      <div style={{ position: 'absolute', left: 72, top: 250, maxWidth: 900 }}>
        <div style={{
          fontFamily: 'IBM Plex Mono', fontWeight: 600, fontSize: 20, letterSpacing: '0.22em',
          color: C.amber, opacity: label, clipPath: `inset(0 ${(1 - label) * 100}% 0 0)`,
        }}>
          BERTH SPECIMEN TARGET · DOM-ONLY PORTAL
        </div>
        <div style={{
          marginTop: 26, fontFamily: 'Space Grotesk', fontWeight: 700, fontSize: 96, lineHeight: 1.02,
          letterSpacing: '-0.03em', color: C.bone, opacity: line1,
          clipPath: `inset(0 ${(1 - line1) * 100}% 0 0)`,
        }}>
          This portal has no API.
        </div>
        <div style={{
          marginTop: 24, fontFamily: 'Inter', fontSize: 32, color: 'rgba(242,239,233,0.82)',
          opacity: line2, transform: `translateY(${(1 - line2) * 14}px)`,
        }}>
          Freight and customs. Every action lives in the DOM.
        </div>
      </div>
    </AbsoluteFill>
  );
};

const FAIL_ROWS = [
  { n: '01', text: 'A screenshot cannot name a control.' },
  { n: '02', text: 'cannot prove what changed.' },
  { n: '03', text: 'cannot tell Cancel from Void.' },
];

export const Scene2: React.FC = () => {
  const f = useCurrentFrame();
  const panelIn = reveal(f, 20, 24);
  return (
    <AbsoluteFill style={{ background: C.dark }}>
      <div style={{ position: 'absolute', left: 72, top: 236, width: 740 }}>
        {FAIL_ROWS.map((row, i) => {
          const p = reveal(f, 30 + i * 120);
          return (
            <div key={row.n} style={{ marginBottom: 54, opacity: p, transform: `translateY(${(1 - p) * 22}px)` }}>
              <div style={{ fontFamily: 'IBM Plex Mono', fontWeight: 600, fontSize: 18, letterSpacing: '0.22em', color: C.amber, marginBottom: 12 }}>
                {row.n}
              </div>
              <div style={{ fontFamily: 'Space Grotesk', fontWeight: 700, fontSize: 54, lineHeight: 1.08, letterSpacing: '-0.02em', color: C.bone, position: 'relative', display: 'inline-block' }}>
                {row.text}
                {i === 2 ? (
                  <span style={{
                    position: 'absolute', left: 0, bottom: 4, height: 14, background: 'rgba(63,224,156,0.22)',
                    width: `${reveal(f, 420, 26) * 100}%`,
                  }} />
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
      <Panel
        x={900} y={258} w={940} h={529} label="LIVE DISSECTOR · 3-WAY SYNC" ground="dark"
        style={{ opacity: panelIn, transform: `translateX(${(1 - panelIn) * 60}px) scale(${1.03 - 0.03 * panelIn})` }}
      >
        <OffthreadVideo
          src={staticFile('footage/hero-dissector.mp4')}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          trimBefore={90} trimAfter={330} muted
        />
      </Panel>
    </AbsoluteFill>
  );
};

const STAGES = ['ACCESSIBILITY TREE', 'SCXML', 'EARS', 'FAST-CHECK'];

export const Scene3: React.FC = () => {
  const f = useCurrentFrame();
  const claim = reveal(f, 14);
  return (
    <AbsoluteFill style={{ background: C.dark }}>
      <div style={{
        position: 'absolute', left: 72, top: 168, fontFamily: 'Space Grotesk', fontWeight: 700,
        fontSize: 58, letterSpacing: '-0.025em', color: C.bone, opacity: claim,
        clipPath: `inset(0 ${(1 - claim) * 100}% 0 0)`,
      }}>
        It crawls the live tree and compiles a statechart.
      </div>
      <div style={{ position: 'absolute', left: 72, top: 330, width: 300 }}>
        {STAGES.map((s, i) => {
          const on = reveal(f, 60 + i * 90, 12);
          return (
            <div key={s} style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 34, opacity: 0.35 + 0.65 * on }}>
              <span style={{
                width: 14, height: 14, background: on > 0.5 ? C.emerald : 'transparent',
                border: `1px solid ${on > 0.5 ? C.emerald : C.ruleDark}`, display: 'inline-block',
              }} />
              <span style={{ fontFamily: 'IBM Plex Mono', fontWeight: 600, fontSize: 19, letterSpacing: '0.16em', color: on > 0.5 ? C.bone : C.mutedDark }}>
                {s}
              </span>
            </div>
          );
        })}
        <div style={{ marginTop: 58, fontFamily: 'IBM Plex Mono', fontWeight: 600, fontSize: 18, letterSpacing: '0.14em', color: C.emerald, opacity: reveal(f, 430) }}>
          100+ GENERATIVE SEQUENCES
        </div>
        <div style={{ marginTop: 12, fontFamily: 'IBM Plex Mono', fontWeight: 600, fontSize: 18, letterSpacing: '0.14em', color: C.emerald, opacity: reveal(f, 480) }}>
          PBT VERIFIED
        </div>
      </div>
      <Panel x={430} y={268} w={1400} h={787} label="WORKBENCH · LIVE COMPILE" ground="dark" style={{ opacity: reveal(f, 30, 20) }}>
        <OffthreadVideo
          src={staticFile('footage/workbench-compile.mp4')}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          trimBefore={0} trimAfter={450} muted
        />
      </Panel>
    </AbsoluteFill>
  );
};

const SCHEMA = [
  { key: '"tool"', val: '"continue"', dim: false },
  { key: '"args"', val: '{', dim: false },
  { key: '"containerId"', val: '"[A-Z]{4}[0-9]{7}"', dim: false },
  { key: '"weightTons"', val: '"0.1 .. 100"', dim: false },
  { key: '"status"', val: '"Hold | Cleared"', dim: false },
  { key: '}', val: '', dim: true },
];

export const Scene4: React.FC = () => {
  const f = useCurrentFrame();
  const observed = reveal(f, 210, 22);
  const observedText = 'OBSERVED: HoldReleaseModal';
  return (
    <AbsoluteFill style={{ background: C.dark }}>
      <div style={{ position: 'absolute', left: 72, top: 240, width: 560 }}>
        <div style={{ fontFamily: 'IBM Plex Mono', fontWeight: 600, fontSize: 19, letterSpacing: '0.2em', color: C.emerald, marginBottom: 24 }}>
          TYPED TOOL SCHEMA
        </div>
        <div style={{ fontFamily: 'IBM Plex Mono', fontSize: 26, lineHeight: 1.65, color: C.bone }}>
          {SCHEMA.map((row, i) => {
            const p = reveal(f, 30 + i * 22, 12);
            return (
              <div key={i} style={{ opacity: p, transform: `translateX(${(1 - p) * -14}px)`, display: 'flex', gap: 28 }}>
                <span style={{ color: C.emerald, minWidth: 190 }}>{row.key}</span>
                {row.val ? <span style={{ color: 'rgba(242,239,233,0.72)' }}>{row.val}</span> : null}
              </div>
            );
          })}
        </div>
        <div style={{ marginTop: 40, fontFamily: 'IBM Plex Mono', fontWeight: 600, fontSize: 19, letterSpacing: '0.16em', color: C.amber, opacity: reveal(f, 170) }}>
          VALIDATED BEFORE THE BROWSER OPENS
        </div>
      </div>
      <Panel x={700} y={262} w={1130} h={636} label="LIVE MCP RUNNER · JSON-RPC" ground="dark" style={{ opacity: reveal(f, 20, 20) }}>
        <OffthreadVideo
          src={staticFile('footage/live-runner.mp4')}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          trimBefore={150} trimAfter={500} muted
        />
      </Panel>
      <Cursor path={[{ x: 780, y: 330 }, { x: 1180, y: 470 }, { x: 1520, y: 560 }]} from={40} duration={90} clickAt={90} />
      <div style={{
        position: 'absolute', left: 700, top: 930, fontFamily: 'IBM Plex Mono', fontWeight: 600,
        fontSize: 21, letterSpacing: '0.14em', color: C.emerald, opacity: observed,
      }}>
        {observedText.slice(0, Math.floor(observed * observedText.length))}
      </div>
    </AbsoluteFill>
  );
};
