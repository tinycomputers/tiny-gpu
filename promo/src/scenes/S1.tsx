import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {theme} from '../theme';
import {Entrance, Flash, MaskWord, Pill, SceneShell, Sfx} from '../components/ui';
import {scenes, wf} from '../timeline';

const COLS = 36;
const ROWS = 13;
const PITCH = 48;
const GX = (1920 - COLS * PITCH) / 2;
const GY = 92;
const cl = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const hash = (a: number, b: number) => {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** A field of thread "lanes" rippling out from the centre — hook visual. */
const ThreadField: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const intensity = interpolate(frame, [wf('s1', 'thousands') - 6, wf('s1', 'once')], [0.55, 1], {...cl, easing: theme.ease.inOut});
  const cells: React.ReactNode[] = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const dx = c - (COLS - 1) / 2;
      const dy = (r - (ROWS - 1) / 2) * 1.35;
      const d = Math.hypot(dx, dy);
      const appear = spring({frame: frame - 2 - d * 1.15, fps, config: theme.spring.snappy});
      const wave = Math.sin(d * 0.55 - frame * 0.2 + hash(c, r) * 2.4);
      const lit = Math.pow(Math.max(0, wave), 2) * intensity;
      const exec = hash(c + 9, r + 4) > 0.965 && wave > 0.55; // sparse "executing" flashes
      const size = 30 * interpolate(appear, [0, 1], [0.2, 1]) * (0.82 + lit * 0.28);
      const color = exec ? theme.colors.ok : lit > 0.45 ? theme.colors.primary : theme.colors.primaryDeeper;
      cells.push(
        <div
          key={r * COLS + c}
          style={{
            position: 'absolute',
            left: GX + c * PITCH + (PITCH - size) / 2,
            top: GY + r * PITCH + (PITCH - size) / 2,
            width: size,
            height: size,
            borderRadius: 8,
            background: color,
            opacity: appear * (0.14 + lit * 0.86),
            boxShadow: exec ? `0 0 14px ${color}88` : undefined,
          }}
        />,
      );
    }
  }
  return <>{cells}</>;
};

const Counter: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const start = wf('s1', 'thousands') - 4;
  const p = spring({frame: frame - start, fps, config: {damping: 30, stiffness: 55}});
  const n = Math.round(p * 4096);
  return (
    <Entrance delay={start - 6} y={24}>
      <Pill size={26} color={theme.colors.textSoft}>
        <span style={{width: 12, height: 12, borderRadius: 6, background: theme.colors.ok, boxShadow: `0 0 14px ${theme.colors.ok}`}} />
        Active threads
        <span style={{fontFamily: theme.fonts.mono, fontWeight: 700, color: theme.colors.primary, letterSpacing: 0, fontVariantNumeric: 'tabular-nums', minWidth: 110, textAlign: 'right'}}>
          {n.toLocaleString('en-US')}
        </span>
      </Pill>
    </Entrance>
  );
};

export const S1: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const dur = scenes[0].dur;
  const zoom = interpolate(frame, [0, dur], [1, 1.06], {easing: theme.ease.inOut});
  const really = wf('s1', 'really');
  const under = spring({frame: frame - really - 4, fps, config: theme.spring.smooth});
  const words1 = ['What', 'is', 'your', 'GPU'];
  const pop = (i: number, base: number) => spring({frame: frame - base - i * 4, fps, config: theme.spring.snappy});
  return (
    <AbsoluteFill>
      <SceneShell dur={dur}>
        <div style={{position: 'absolute', inset: 0, transform: `scale(${zoom})`}}>
          <ThreadField />
        </div>
        {/* legibility scrim behind the headline */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 250,
            height: 400,
            background: 'radial-gradient(ellipse 52% 56% at 50% 50%, rgba(2,6,23,0.94), rgba(2,6,23,0.7) 55%, transparent 100%)',
          }}
        />
        <div style={{position: 'absolute', left: 0, right: 0, top: 292, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6}}>
          <div style={{display: 'flex', gap: 34, fontFamily: theme.fonts.sans, fontWeight: 800, fontSize: 150, letterSpacing: '-0.045em', lineHeight: 1.04, color: theme.colors.text}}>
            {words1.map((w, i) => (
              <MaskWord key={i} delay={8 + i * 4} config={theme.spring.snappy}>
                {w}
              </MaskWord>
            ))}
          </div>
          <div style={{display: 'flex', gap: 34, fontFamily: theme.fonts.sans, fontWeight: 800, fontSize: 150, letterSpacing: '-0.045em', lineHeight: 1.04}}>
            <span style={{position: 'relative', display: 'inline-block'}}>
              <MaskWord delay={22} style={{color: theme.colors.primary}}>
                really
              </MaskWord>
              <span
                style={{
                  position: 'absolute',
                  left: 0,
                  bottom: -2,
                  height: 10,
                  width: `${under * 100}%`,
                  borderRadius: 6,
                  background: theme.colors.primary,
                  boxShadow: theme.glow(theme.colors.primary, 0.35),
                }}
              />
            </span>
            <MaskWord delay={28} style={{color: theme.colors.text}}>
              doing?
            </MaskWord>
          </div>
        </div>
        <div style={{position: 'absolute', left: 0, right: 0, top: 750, display: 'flex', justifyContent: 'center'}}>
          <Counter />
        </div>
      </SceneShell>
      <Sfx name="hit" at={4} volume={0.45} />
      <Flash at={4} peak={0.05} />
      <Sfx name="whoosh" at={6} volume={0.35} />
      <Sfx name="pop" at={really - 2} volume={0.4} />
      <Sfx name="riser" at={wf('s1', 'thousands') - 20} volume={0.35} />
    </AbsoluteFill>
  );
};
