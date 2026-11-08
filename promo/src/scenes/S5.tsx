import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import sim from '../data/sim.json';
import {theme} from '../theme';
import {Card, CheckIcon, ChevronDown, Entrance, PlayIcon, SceneShell, Sfx, SlidersIcon, StepIcon, UndoIcon} from '../components/ui';
import {scenes, wf} from '../timeline';

const cl = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const S = sim.sort;
const N = 16;
const MEM = S.memory.map((r) => r.slice(0, N));
const CYC = S.cycles;
const MAXV = 99;
const CH_H = 400; // chart plot height

// ops = total element swaps so far (diff of real memory)
const swapsAt: number[] = [0];
for (let c = 1; c < CYC; c++) {
  let d = 0;
  for (let i = 0; i < N; i++) if (MEM[c][i] !== MEM[c - 1][i]) d++;
  swapsAt.push(swapsAt[c - 1] + d / 2);
}
const changed = (c: number) => MEM[c].map((v, i) => (c > 0 ? v !== MEM[c - 1][i] : false));

export const S5: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const dur = scenes[4].dur;
  const startRun = wf('s5', 'sort') - 8;
  const endRun = wf('s5', 'barrier', 1) + 22;
  const prog = interpolate(frame, [startRun, endRun], [0, CYC - 1], {...cl, easing: theme.ease.inOut});
  const c0 = Math.floor(prog);
  const c1 = Math.min(CYC - 1, c0 + 1);
  const f = prog - c0;
  const ease = theme.ease.inOut(f);
  const done = prog >= CYC - 1.001;
  const ch = changed(c1);
  const phase = c0 % 2 === 0 ? 'EVEN PHASE' : 'ODD PHASE';
  const press = spring({frame: frame - (startRun - 4), fps, config: {damping: 14, stiffness: 260}});
  const pressed = interpolate(press, [0, 0.4, 1], [0, 1, 0], cl);
  const forty = wf('s5', 'forty');
  const sortedAt = endRun + 4;
  const badge = spring({frame: frame - sortedAt, fps, config: theme.spring.bouncy});
  const fortyP = spring({frame: frame - forty, fps, config: theme.spring.snappy});
  const pitch = 70;

  return (
    <AbsoluteFill>
      <SceneShell dur={dur}>
        {/* Controls */}
        <div style={{position: 'absolute', left: 96, top: 86, width: 470}}>
          <Entrance delay={0} y={46}>
            <div style={{height: 800, borderRadius: 28, padding: 34, background: `${theme.colors.surface}`, border: `1px solid ${theme.colors.surface2}`, boxShadow: '0 30px 60px -30px rgba(0,0,0,0.8)'}}>
              <div style={{display: 'flex', alignItems: 'center', gap: 14, fontFamily: theme.fonts.sans, fontWeight: 700, fontSize: 30, color: theme.colors.text}}>
                <SlidersIcon size={32} color={theme.colors.primaryDeep} />
                Controls
              </div>
              <div style={{marginTop: 34, fontFamily: theme.fonts.sans, fontWeight: 700, fontSize: 17, letterSpacing: '0', color: theme.colors.textDim}}>Select kernel</div>
              <div style={{marginTop: 12, height: 64, borderRadius: 16, background: theme.colors.surface2, border: '1px solid #475569', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 22px', fontFamily: theme.fonts.sans, fontSize: 24, color: theme.colors.text}}>
                Odd-Even Sort
                <ChevronDown size={26} />
              </div>
              <div style={{marginTop: 26, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14}}>
                {[{i: <StepIcon size={24} color={theme.colors.textSoft} />, t: 'Step'}, {i: <UndoIcon size={24} color={theme.colors.textSoft} />, t: 'Reset'}].map((b) => (
                  <div key={b.t} style={{height: 64, borderRadius: 16, background: theme.colors.surface2, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, fontFamily: theme.fonts.sans, fontWeight: 600, fontSize: 23, color: theme.colors.textSoft}}>
                    {b.i}
                    {b.t}
                  </div>
                ))}
              </div>
              <div style={{marginTop: 14, height: 72, borderRadius: 16, background: theme.colors.primaryDeep, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14, fontFamily: theme.fonts.sans, fontWeight: 700, fontSize: 27, color: '#fff', transform: `scale(${1 - pressed * 0.05})`, boxShadow: `0 12px 34px ${theme.colors.primaryDeep}55`}}>
                <PlayIcon size={26} />
                Auto Run
              </div>
              <div style={{marginTop: 38, paddingTop: 30, borderTop: `1px solid ${theme.colors.surface2}`, display: 'flex', flexDirection: 'column', gap: 24, fontFamily: theme.fonts.sans, fontSize: 24, color: theme.colors.textDim}}>
                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                  <span>Phase:</span>
                  <span style={{fontFamily: theme.fonts.mono, fontWeight: 700, fontSize: 21, color: theme.colors.primary, background: 'rgba(79,70,229,0.2)', padding: '5px 14px', borderRadius: 8}}>{frame < startRun ? 'IDLE' : done ? 'DONE' : phase}</span>
                </div>
                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                  <span>Ops:</span>
                  <span style={{fontFamily: theme.fonts.mono, fontWeight: 700, color: theme.colors.text, fontVariantNumeric: 'tabular-nums'}}>{Math.round(swapsAt[c0] + (swapsAt[c1] - swapsAt[c0]) * ease)}</span>
                </div>
                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                  <span>Cycles:</span>
                  <span style={{fontFamily: theme.fonts.mono, fontWeight: 700, color: done ? theme.colors.ok : theme.colors.text, fontVariantNumeric: 'tabular-nums'}}>{Math.max(0, c0 + (done ? 1 : 0))} / 40</span>
                </div>
              </div>
            </div>
          </Entrance>
        </div>

        {/* Global memory chart */}
        <div style={{position: 'absolute', left: 606, top: 86, width: 1218}}>
          <Entrance delay={6} y={46}>
            <div style={{height: 800, borderRadius: 28, padding: '30px 38px', background: `${theme.colors.surface}`, border: `1px solid ${theme.colors.surface2}`, boxShadow: '0 30px 60px -30px rgba(0,0,0,0.8)', position: 'relative'}}>
              <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
                <div style={{fontFamily: theme.fonts.sans, fontWeight: 700, fontSize: 30, color: theme.colors.text}}>Global Memory</div>
                <div style={{display: 'flex', alignItems: 'center', gap: 12, padding: '8px 18px', borderRadius: 999, opacity: frame < forty - 6 ? 1 : 0, background: 'rgba(51,65,85,0.7)', fontFamily: theme.fonts.sans, fontSize: 20, color: theme.colors.textDim}}>
                  <span style={{width: 12, height: 12, borderRadius: 6, background: theme.colors.primaryDeep}} />
                  memory[0..15]
                </div>
              </div>
              {/* bars */}
              <div style={{position: 'relative', marginTop: 54, height: CH_H + 60, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: pitch - 48}}>
                {Array.from({length: N}).map((_, i) => {
                  const v = MEM[c0][i] + (MEM[c1][i] - MEM[c0][i]) * ease;
                  const hot = ch[i] && !done && f > 0.02 && f < 0.98;
                  const h = (v / MAXV) * CH_H;
                  const enter = spring({frame: frame - (8 + i * 2), fps, config: theme.spring.smooth});
                  const col = done ? cm01(i / (N - 1)) : hot ? theme.colors.ok : theme.colors.primaryDeep;
                  return (
                    <div key={i} style={{width: 48, height: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', opacity: enter, transform: `translateY(${interpolate(enter, [0, 1], [30, 0])}px)`}}>
                      <div style={{fontFamily: theme.fonts.mono, fontWeight: 700, fontSize: 20, color: hot ? theme.colors.ok : theme.colors.textDim, marginBottom: 8}}>{Math.round(v)}</div>
                      <div style={{width: 48, height: Math.max(8, h * enter), borderRadius: '10px 10px 4px 4px', background: col, boxShadow: hot ? `0 0 26px ${theme.colors.ok}99` : done ? `0 0 18px ${col}66` : undefined}} />
                      <div style={{marginTop: 10, fontFamily: theme.fonts.mono, fontSize: 15, color: theme.colors.textMute}}>{i}</div>
                    </div>
                  );
                })}
              </div>
              {/* thread mask */}
              <div style={{position: 'absolute', left: 38, right: 38, bottom: 34}}>
                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 12}}>
                  <span style={{fontFamily: theme.fonts.sans, fontWeight: 700, fontSize: 17, letterSpacing: '0', color: theme.colors.textMute}}>Thread mask</span>
                  <span style={{fontFamily: theme.fonts.sans, fontSize: 17, color: theme.colors.textMute}}>Green = Executing</span>
                </div>
                <div style={{display: 'flex', gap: 3, height: 44, padding: 5, borderRadius: 12, background: theme.colors.bg2, border: `1px solid ${theme.colors.surface2}`}}>
                  {Array.from({length: 8}).map((_, t) => {
                    const on = frame >= startRun && !done && ((c0 + t) % 3 !== 2 || f > 0.5);
                    return <div key={t} style={{flex: 1, borderRadius: 7, background: on ? theme.colors.ok : theme.colors.surface2, opacity: on ? 0.9 : 0.5, boxShadow: on ? `0 0 14px ${theme.colors.ok}66` : undefined}} />;
                  })}
                </div>
              </div>
            </div>
          </Entrance>
        </div>

        {/* "40 cycles" punch + sorted badge */}
        <div style={{position: 'absolute', left: 606, top: 86, width: 1218, height: 800, pointerEvents: 'none'}}>
          <div style={{position: 'absolute', right: 36, top: 22, opacity: fortyP * (1 - badge), transform: `translateY(${interpolate(fortyP, [0, 1], [20, 0])}px)`}}>
            <div style={{fontFamily: theme.fonts.sans, fontWeight: 800, fontSize: 64, letterSpacing: '-0.03em', color: theme.colors.primary}}>40 cycles</div>
          </div>
          <div
            style={{
              position: 'absolute',
              right: 36,
              top: 18,
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              padding: '10px 24px',
              borderRadius: 16,
              background: 'rgba(74,222,128,0.14)',
              border: `1px solid ${theme.colors.ok}88`,
              opacity: badge,
              transform: `scale(${interpolate(badge, [0, 1], [0.7, 1])})`,
            }}
          >
            <CheckIcon size={30} />
            <span style={{fontFamily: theme.fonts.sans, fontWeight: 800, fontSize: 28, color: theme.colors.ok}}>SORTED · 40 cycles</span>
          </div>
        </div>
      </SceneShell>
      <Sfx name="whoosh" at={2} volume={0.3} />
      <Sfx name="pop" at={startRun - 6} volume={0.5} />
      <Sfx name="riser" at={startRun} volume={0.25} />
      <Sfx name="hit" at={forty - 2} volume={0.35} />
      <Sfx name="shimmer" at={sortedAt} volume={0.4} />
    </AbsoluteFill>
  );
};

// indigo→purple ramp for the final sorted state
const hex2 = (n: number) => Math.round(n).toString(16).padStart(2, '0');
const cm01 = (t: number) => {
  const a = [99, 102, 241];
  const b = [192, 132, 252];
  return `#${hex2(a[0] + (b[0] - a[0]) * t)}${hex2(a[1] + (b[1] - a[1]) * t)}${hex2(a[2] + (b[2] - a[2]) * t)}`;
};
