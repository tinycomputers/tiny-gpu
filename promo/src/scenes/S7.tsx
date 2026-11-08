import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {theme} from '../theme';
import {Card, CheckIcon, Entrance, Flash, GithubIcon, Logo, MaskWord, Pill, SceneShell, Sfx, Sheen, StarIcon, Wordmark} from '../components/ui';
import {scenes, wf} from '../timeline';

const cl = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

const Typed: React.FC<{text: string; at: number; cps?: number}> = ({text, at, cps = 34}) => {
  const frame = useCurrentFrame();
  const n = Math.floor(Math.max(0, frame - at) * (cps / 30));
  return <>{text.slice(0, n)}</>;
};

export const S7: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const dur = scenes[6].dur;
  const install = wf('s7', 'install') - 14;
  const command = wf('s7', 'command') - 18;
  const tiny = wf('s7', 'tinygpu') - 10;
  const see = wf('s7', 'see');
  const tryIt = wf('s7', 'try');
  const done1 = install + 34;
  const done2 = command + 44;

  // terminal exits as the lockup arrives
  const termOut = interpolate(frame, [tiny - 14, tiny + 4], [0, 1], {...cl, easing: theme.ease.in});
  const lockP = spring({frame: frame - tiny, fps, config: theme.spring.smooth});
  const cta = spring({frame: frame - tryIt, fps, config: theme.spring.bouncy});
  const breathe = 1 + Math.sin(frame / 20) * 0.012;
  const sweep = interpolate(frame, [tryIt + 10, tryIt + 46], [-30, 130], {...cl, easing: theme.ease.inOut});
  const seeWords = ['See', 'how', 'GPUs', 'really', 'think.'];

  return (
    <AbsoluteFill>
      <SceneShell dur={dur} exit={false}>
        {/* terminal */}
        <div style={{position: 'absolute', left: 300, top: 230, width: 1320, opacity: 1 - termOut, transform: `translateY(${-termOut * 60}px) scale(${1 - termOut * 0.06})`, filter: `blur(${termOut * 8}px)`}}>
          <Entrance delay={4} y={50}>
            <Card title="~/tiny-gpu" mono style={{height: 470}}>
              <div style={{padding: '36px 46px', fontFamily: theme.fonts.mono, fontSize: 36, fontWeight: 500, color: theme.colors.textSoft, lineHeight: 1.7}}>
                <div>
                  <span style={{color: theme.colors.ok}}>$ </span>
                  <Typed text="pip install -e ." at={install} />
                </div>
                <div style={{color: theme.colors.textDim, opacity: frame >= done1 ? 1 : 0, fontSize: 30}}>
                  Successfully installed <span style={{color: theme.colors.primary}}>tinygpu-2.0.0</span>
                </div>
                <div style={{marginTop: 12}}>
                  <span style={{color: theme.colors.ok}}>$ </span>
                  <Typed text="python -m examples.run_odd_even_sort" at={command} cps={46} />
                </div>
                <div style={{display: 'flex', alignItems: 'center', gap: 12, opacity: frame >= done2 ? 1 : 0, fontSize: 30, color: theme.colors.ok}}>
                  <CheckIcon size={34} />
                  GIF saved: run_odd_even_sort.gif
                </div>
              </div>
            </Card>
          </Entrance>
        </div>

        {/* lockup */}
        <div style={{position: 'absolute', left: 0, right: 0, top: 150, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: lockP}}>
          <div style={{transform: `scale(${interpolate(lockP, [0, 1], [0.7, 1]) * breathe})`}}>
            <Logo size={140} />
          </div>
          <div style={{marginTop: 34, transform: `translateY(${interpolate(lockP, [0, 1], [30, 0])}px)`}}>
            <Wordmark size={190} />
          </div>
          <div style={{marginTop: 34, display: 'flex', gap: 22, fontFamily: theme.fonts.sans, fontWeight: 700, fontSize: 60, letterSpacing: '-0.03em'}}>
            {seeWords.map((w, i) => (
              <MaskWord key={i} delay={see + i * 5} style={w === 'really' ? {color: theme.colors.primary} : {color: theme.colors.text}}>
                {w}
              </MaskWord>
            ))}
          </div>

          {/* CTA */}
          <div style={{marginTop: 54, opacity: cta, transform: `translateY(${interpolate(cta, [0, 1], [30, 0])}px) scale(${interpolate(cta, [0, 1], [0.85, 1]) * breathe})`}}>
            <div
              style={{
                position: 'relative',
                overflow: 'hidden',
                display: 'flex',
                alignItems: 'center',
                gap: 20,
                height: 96,
                padding: '0 54px',
                borderRadius: 24,
                background: theme.colors.primaryDeep,
                boxShadow: theme.glow(theme.colors.primaryDeep, 0.9),
                border: '1px solid rgba(255,255,255,0.3)',
                fontFamily: theme.fonts.sans,
                fontWeight: 800,
                fontSize: 40,
                color: '#fff',
                letterSpacing: '-0.01em',
              }}
            >
              <GithubIcon size={46} />
              Try it today
              <Sheen at={tryIt + 6} dur={40} />
            </div>
          </div>
          <div style={{marginTop: 28, display: 'flex', alignItems: 'center', gap: 22}}>
            <Entrance delay={tryIt + 10} y={20}>
              <div style={{fontFamily: theme.fonts.mono, fontWeight: 500, fontSize: 28, color: theme.colors.textSoft}}>github.com/tinycomputers/tiny-gpu</div>
            </Entrance>
            <Entrance delay={tryIt + 16} y={20}>
              <Pill size={20} color={theme.colors.textDim}>
                <StarIcon size={24} />
                Star it
              </Pill>
            </Entrance>
            <Entrance delay={tryIt + 22} y={20}>
              <Pill size={20} color={theme.colors.textDim}>MIT · Python 3.13</Pill>
            </Entrance>
          </div>
        </div>
      </SceneShell>
      <Sfx name="whoosh" at={2} volume={0.3} />
      <Flash at={tryIt - 2} peak={0.08} />
      <Sfx name="tick" at={install + 2} volume={0.35} />
      <Sfx name="tick" at={command + 2} volume={0.35} />
      <Sfx name="shimmer" at={done2} volume={0.3} />
      <Sfx name="riser" at={tiny - 26} volume={0.3} />
      <Sfx name="hit" at={tiny} volume={0.6} />
      <Sfx name="shimmer" at={tryIt} volume={0.45} />
      <Sfx name="pop" at={tryIt - 2} volume={0.4} />
    </AbsoluteFill>
  );
};
