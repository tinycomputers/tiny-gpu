import React from 'react';
import {AbsoluteFill, Composition, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {Audio} from '@remotion/media';
import {TransitionSeries, springTiming} from '@remotion/transitions';
import {fade} from '@remotion/transitions/fade';
import {slide} from '@remotion/transitions/slide';
import {Backdrop, Grade, Grain, Vignette} from './components/fx';
import {Logo} from './components/ui';
import {FPS, H, IDS, TOTAL, TRANS, VO_OFFSET, scenes, starts, voIntervals, W} from './timeline';
import {theme} from './theme';
import {S1} from './scenes/S1';
import {S2} from './scenes/S2';
import {S3} from './scenes/S3';
import {S4} from './scenes/S4';
import {S5} from './scenes/S5';
import {S6} from './scenes/S6';
import {S7} from './scenes/S7';

const SCENE = [S1, S2, S3, S4, S5, S6, S7];

/** Music ducks under the voiceover, swells in the gaps / intro / outro. */
const musicVolume = (frame: number) => {
  let d = Infinity;
  for (const [a, b] of voIntervals) d = Math.min(d, frame < a ? a - frame : frame > b ? frame - b : 0);
  const base = interpolate(d, [0, 14], [0.13, 0.3], {extrapolateRight: 'clamp'});
  const fadeIn = interpolate(frame, [0, 24], [0, 1], {extrapolateRight: 'clamp'});
  const fadeOut = interpolate(frame, [TOTAL - 70, TOTAL], [1, 0], {extrapolateLeft: 'clamp'});
  return base * fadeIn * fadeOut;
};

/** Small corner mark + thin progress line (keeps retention cues on screen). */
const Chrome: React.FC = () => {
  const frame = useCurrentFrame();
  const hide = (a: number, b: number) => interpolate(frame, [a, a + 10, b - 10, b], [1, 0, 0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const op = Math.min(hide(starts[1] + 4, starts[2] + 6), hide(starts[6] - 6, TOTAL + 10)) * interpolate(frame, [30, 50], [0, 0.9], {extrapolateRight: 'clamp'}) * (frame < starts[1] ? 1 : 1);
  return (
    <>
      <div style={{position: 'absolute', left: 56, top: 26, display: 'flex', alignItems: 'center', gap: 12, opacity: op}}>
        <Logo size={34} glow={false} />
        <div style={{fontFamily: theme.fonts.sans, fontWeight: 800, fontSize: 25, letterSpacing: '-0.02em', color: theme.colors.text}}>
          Tiny<span style={{color: theme.colors.primary}}>GPU</span>
        </div>
      </div>
      <div style={{position: 'absolute', left: 0, bottom: 0, height: 5, width: `${(frame / TOTAL) * 100}%`, background: theme.colors.primaryDeep}} />
    </>
  );
};

const Promo: React.FC = () => (
  <AbsoluteFill style={{background: theme.colors.bg}}>
    <Backdrop />
    <TransitionSeries>
      {scenes.map((sc, i) => {
        const Scene = SCENE[i];
        return (
          <React.Fragment key={sc.id}>
            {i > 0 && (
              <TransitionSeries.Transition
                presentation={i % 2 === 1 ? slide({direction: 'from-right'}) : i === 4 ? slide({direction: 'from-bottom'}) : fade()}
                timing={springTiming({config: {damping: 26, stiffness: 180}, durationInFrames: TRANS, durationRestThreshold: 0.001})}
              />
            )}
            <TransitionSeries.Sequence durationInFrames={sc.dur}>
              <Scene />
            </TransitionSeries.Sequence>
          </React.Fragment>
        );
      })}
    </TransitionSeries>
    <Chrome />
    <Grade />
    <Grain />
    <Vignette />
    {/* audio */}
    <Audio src={staticFile('audio/music.mp3')} volume={musicVolume} />
    {IDS.map((id, i) => (
      <Sequence key={id} from={starts[i] + VO_OFFSET} layout="none">
        <Audio src={staticFile(`audio/${id}.mp3`)} volume={1} />
      </Sequence>
    ))}
  </AbsoluteFill>
);

export const Root: React.FC = () => (
  <Composition id="Promo" component={Promo} durationInFrames={TOTAL} fps={FPS} width={W} height={H} />
);
