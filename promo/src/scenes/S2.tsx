import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {theme} from '../theme';
import {Entrance, Flash, Logo, Pill, SceneShell, Sfx, Wordmark} from '../components/ui';
import {scenes, wf} from '../timeline';

const Stat: React.FC<{value: number; label: string; delay: number; hero?: boolean}> = ({value, label, delay, hero}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = spring({frame: frame - delay - 6, fps, config: {damping: 30, stiffness: 70}});
  return (
    <Entrance delay={delay} y={30}>
      <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', width: 250}}>
        <div style={{fontFamily: theme.fonts.sans, fontWeight: 800, fontSize: 92, lineHeight: 1, letterSpacing: '-0.03em', color: hero ? theme.colors.primary : theme.colors.text, fontVariantNumeric: 'tabular-nums'}}>
          {Math.round(p * value)}
        </div>
        <div style={{marginTop: 14, fontFamily: theme.fonts.sans, fontWeight: 600, fontSize: 22, letterSpacing: '0', color: theme.colors.textMute}}>{label}</div>
      </div>
    </Entrance>
  );
};

const Divider: React.FC<{delay: number}> = ({delay}) => {
  const p = spring({frame: useCurrentFrame() - delay, fps: 30, config: theme.spring.smooth});
  return <div style={{width: 2, height: 110 * p, background: `linear-gradient(180deg, transparent, ${theme.colors.surface2}, transparent)`}} />;
};

export const S2: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const dur = scenes[1].dur;
  const tiny = wf('s2', 'tinygpu');
  const logoP = spring({frame: frame - (tiny - 8), fps, config: theme.spring.bouncy});
  const breathe = 1 + Math.sin(frame / 22) * 0.012;
  const orbit = frame / 38;
  const edu = wf('s2', 'educational');
  const py = wf('s2', 'python');
  return (
    <AbsoluteFill>
      <SceneShell dur={dur}>
        <div style={{position: 'absolute', left: 0, right: 0, top: 96, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
          {/* mark + orbiting thread dots */}
          <div style={{position: 'relative', width: 230, height: 230, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
            {Array.from({length: 8}).map((_, i) => {
              const a = orbit + (i / 8) * Math.PI * 2;
              const rp = spring({frame: frame - (tiny + 6 + i * 3), fps, config: theme.spring.smooth});
              return (
                <div
                  key={i}
                  style={{
                    position: 'absolute',
                    left: 115 + Math.cos(a) * 128 * rp - 9,
                    top: 115 + Math.sin(a) * 128 * rp - 9,
                    width: 18,
                    height: 18,
                    borderRadius: 5,
                    background: i === 0 ? theme.colors.ok : theme.colors.primary,
                    opacity: rp * (i === 0 ? 1 : 0.55),
                    boxShadow: i === 0 ? `0 0 16px ${theme.colors.ok}` : undefined,
                  }}
                />
              );
            })}
            <div style={{transform: `scale(${interpolate(logoP, [0, 1], [0.3, 1]) * breathe}) rotate(${interpolate(logoP, [0, 1], [-35, 0])}deg)`, opacity: Math.min(1, logoP * 2)}}>
              <Logo size={164} />
            </div>
          </div>
          <div style={{marginTop: 40}}>
            <Entrance delay={tiny - 2} y={50} from={0.9} config={theme.spring.snappy}>
              <Wordmark size={210} />
            </Entrance>
          </div>
          <div style={{marginTop: 44}}>
            <Entrance delay={edu - 4} y={26}>
              <Pill size={26}>Educational GPU simulator</Pill>
            </Entrance>
          </div>
          <div style={{marginTop: 66, display: 'flex', alignItems: 'center', gap: 40}}>
            <Stat value={512} label="Threads" delay={wf('s2', 'simulator') - 2} />
            <Divider delay={wf('s2', 'simulator') + 2} />
            <Stat value={1} label="Visualizer" delay={wf('s2', 'written') - 2} hero />
            <Divider delay={wf('s2', 'written') + 2} />
            <Stat value={0} label="Hardware" delay={py - 6} />
          </div>
        </div>
      </SceneShell>
      <Sfx name="hit" at={tiny - 4} volume={0.55} />
      <Flash at={tiny - 4} peak={0.1} />
      <Sfx name="whoosh" at={tiny - 14} volume={0.4} />
      <Sfx name="shimmer" at={tiny + 14} volume={0.3} />
      <Sfx name="pop" at={edu} volume={0.35} />
      <Sfx name="tick" at={wf('s2', 'simulator')} volume={0.4} />
      <Sfx name="tick" at={wf('s2', 'written')} volume={0.4} />
      <Sfx name="tick" at={py - 4} volume={0.4} />
    </AbsoluteFill>
  );
};
