import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import sim from '../data/sim.json';
import {theme} from '../theme';
import {CheckIcon, Entrance, FilmIcon, SceneShell, Sfx} from '../components/ui';
import {scenes, wf} from '../timeline';

const cl = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const VA = sim.vecadd.memory[sim.vecadd.memory.length - 1]; // real final memory
const A = VA.slice(0, 8);
const B = VA.slice(8, 16);
const C = VA.slice(16, 24);

const CardShell: React.FC<{delay: number; tint: string; icon: React.ReactNode; title: string; desc: string; children: React.ReactNode}> = ({delay, tint, icon, title, desc, children}) => (
  <Entrance delay={delay} y={54} config={theme.spring.smooth}>
    <div style={{height: 520, borderRadius: 28, padding: 32, background: `${theme.colors.surface}`, border: `1px solid ${theme.colors.surface2}`, boxShadow: '0 30px 60px -30px rgba(0,0,0,0.8)'}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 18}}>
        <div style={{width: 62, height: 62, borderRadius: 16, background: `${tint}26`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{icon}</div>
        <div style={{flex: 1}}>
          <div style={{fontFamily: theme.fonts.sans, fontWeight: 700, fontSize: 32, color: theme.colors.text, letterSpacing: '-0.01em'}}>{title}</div>
          <div style={{fontFamily: theme.fonts.sans, fontSize: 20, color: theme.colors.textDim, marginTop: 4}}>{desc}</div>
        </div>
      </div>
      <div style={{marginTop: 34, height: 340, position: 'relative'}}>{children}</div>
          </div>
  </Entrance>
);

const Cell: React.FC<{v: number; at: number; color: string; w?: number; glow?: boolean}> = ({v, at, color, w = 56, glow}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = spring({frame: frame - at, fps, config: theme.spring.snappy});
  return (
    <div
      style={{
        width: w,
        height: 62,
        borderRadius: 12,
        background: `${color}22`,
        border: `1.5px solid ${color}${glow ? 'ff' : '88'}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: theme.fonts.mono,
        fontWeight: 700,
        fontSize: 22,
        color: glow ? '#fff' : theme.colors.textSoft,
        opacity: p,
        transform: `scale(${interpolate(p, [0, 1], [0.6, 1])})`,
        boxShadow: undefined,
      }}
    >
      {v}
    </div>
  );
};

const RowLabel: React.FC<{t: string; c?: string}> = ({t, c = theme.colors.textMute}) => (
  <div style={{width: 34, fontFamily: theme.fonts.mono, fontWeight: 700, fontSize: 22, color: c}}>{t}</div>
);

const VectorAdd: React.FC<{start: number}> = ({start}) => {
  const frame = useCurrentFrame();
  const cOn = frame >= start + 46;
  return (
    <div style={{display: 'flex', flexDirection: 'column', gap: 22}}>
      {[{l: 'A', d: A, c: theme.colors.blue, off: 0}, {l: 'B', d: B, c: theme.colors.accent, off: 10}].map((r) => (
        <div key={r.l} style={{display: 'flex', alignItems: 'center', gap: 10}}>
          <RowLabel t={r.l} c={r.c} />
          {r.d.map((v, i) => (
            <Cell key={i} v={v} at={start + 8 + r.off + i * 2} color={r.c} w={50} />
          ))}
        </div>
      ))}
      <div style={{display: 'flex', alignItems: 'center', gap: 10, marginLeft: 44, color: theme.colors.textMute, fontFamily: theme.fonts.mono, fontSize: 18}}>
        ↓ A[i] + B[i] · 8 threads · 1 cycle
      </div>
      <div style={{display: 'flex', alignItems: 'center', gap: 10}}>
        <RowLabel t="C" c={theme.colors.ok} />
        {C.map((v, i) => (
          <div key={i} style={{opacity: cOn ? 1 : 0}}>
            <Cell v={v} at={start + 46 + i * 1.5} color={theme.colors.ok} w={50} glow />
          </div>
        ))}
      </div>
    </div>
  );
};

const Reduction: React.FC<{start: number}> = ({start}) => {
  const levels = [
    [1, 2, 3, 4, 5, 6, 7, 8],
    [3, 7, 11, 15],
    [10, 26],
    [36],
  ];
  return (
    <div style={{display: 'flex', flexDirection: 'column', gap: 20, alignItems: 'center'}}>
      {levels.map((lv, li) => (
        <div key={li} style={{display: 'flex', gap: 10, justifyContent: 'center'}}>
          {lv.map((v, i) => (
            <Cell
              key={i}
              v={v}
              at={start + 8 + li * 12 + i * 2}
              w={Math.min(150, (470 - (lv.length - 1) * 10) / lv.length)}
              color={li === 3 ? theme.colors.primary : li === 0 ? theme.colors.blue : theme.colors.primaryDeep}
              glow={li === 3}
            />
          ))}
        </div>
      ))}
    </div>
  );
};

const BlockSum: React.FC<{start: number}> = ({start}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const blocks = [
    {vals: [1, 2, 3, 4], sum: 10},
    {vals: [5, 6, 7, 8], sum: 26},
  ];
  const total = spring({frame: frame - (start + 60), fps, config: theme.spring.bouncy});
  return (
    <div style={{display: 'flex', flexDirection: 'column', gap: 18}}>
      <div style={{display: 'flex', gap: 22}}>
        {blocks.map((b, bi) => {
          const sp = spring({frame: frame - (start + 36 + bi * 6), fps, config: theme.spring.snappy});
          return (
            <div key={bi} style={{flex: 1, borderRadius: 18, padding: 14, border: `1.5px dashed ${theme.colors.surface2}`, background: 'rgba(2,6,23,0.4)'}}>
              <div style={{fontFamily: theme.fonts.mono, fontSize: 17, color: theme.colors.textMute, marginBottom: 10}}>block {bi} · shared mem</div>
              <div style={{display: 'flex', gap: 8}}>
                {b.vals.map((v, i) => (
                  <Cell key={i} v={v} at={start + 8 + bi * 8 + i * 3} color={theme.colors.accent} w={52} />
                ))}
              </div>
              <div style={{marginTop: 14, height: 56, borderRadius: 12, background: `${theme.colors.primaryDeep}33`, border: `1.5px solid ${theme.colors.primary}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: theme.fonts.mono, fontWeight: 700, fontSize: 26, color: '#fff', opacity: sp, transform: `scale(${interpolate(sp, [0, 1], [0.6, 1])})`}}>
                Σ = {b.sum}
              </div>
            </div>
          );
        })}
      </div>
      <div style={{alignSelf: 'center', fontFamily: theme.fonts.mono, fontWeight: 700, fontSize: 30, color: theme.colors.ok, opacity: total, transform: `scale(${interpolate(total, [0, 1], [0.7, 1])})`}}>
        10 + 26 = 36
      </div>
    </div>
  );
};

export const S6: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const dur = scenes[5].dur;
  const w1 = wf('s6', 'vector') - 6;
  const w2 = wf('s6', 'parallel') - 6;
  const w3 = wf('s6', 'shared') - 6;
  const ex = wf('s6', 'export') - 4;
  const gifW = wf('s6', 'gif');
  const bar = interpolate(frame, [ex + 14, gifW + 14], [0, 1], {...cl, easing: theme.ease.inOut});
  const saved = spring({frame: frame - (gifW + 16), fps, config: theme.spring.bouncy});
  const frames = Math.round(bar * 200);
  return (
    <AbsoluteFill>
      <SceneShell dur={dur}>
        <div style={{position: 'absolute', left: 96, top: 86, width: 1728, display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 36}}>
          <CardShell delay={w1} tint={theme.colors.blue} icon={<FilmIcon size={32} color={theme.colors.blue} />} title="Vector Add" desc="Parallel A + B → C">
            <VectorAdd start={w1} />
          </CardShell>
          <CardShell delay={w2} tint={theme.colors.primaryDeep} icon={<FilmIcon size={32} color={theme.colors.primary} />} title="Parallel Reduction" desc="Sum an array across threads">
            <Reduction start={w2} />
          </CardShell>
          <CardShell delay={w3} tint={theme.colors.accent} icon={<FilmIcon size={32} color={theme.colors.accent} />} title="Block Shared Sum" desc="Per-block shared memory">
            <BlockSum start={w3} />
          </CardShell>
        </div>

        {/* export strip */}
        <div style={{position: 'absolute', left: 96, top: 650, width: 1728}}>
          <Entrance delay={ex} y={50}>
            <div style={{height: 236, borderRadius: 28, padding: '34px 44px', background: `${theme.colors.surface}`, border: `1px solid ${saved > 0.3 ? theme.colors.ok + '88' : theme.colors.surface2}`, boxShadow: saved > 0.3 ? `0 40px 90px -24px rgba(0,0,0,0.75), 0 0 50px ${theme.colors.ok}22` : '0 30px 60px -30px rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', gap: 44}}>
              <div style={{flex: 1}}>
                <div style={{fontFamily: theme.fonts.mono, fontSize: 28, fontWeight: 500, color: theme.colors.textSoft}}>
                  <span style={{color: theme.colors.accent}}>save_animation</span>
                  <span style={{color: theme.colors.textDim}}>(gpu, </span>
                  <span style={{color: theme.colors.ok}}>"run_vector_add.gif"</span>
                  <span style={{color: theme.colors.textDim}}>)</span>
                </div>
                <div style={{marginTop: 26, height: 16, borderRadius: 8, background: theme.colors.bg, border: `1px solid ${theme.colors.surface2}`, overflow: 'hidden'}}>
                  <div style={{width: `${bar * 100}%`, height: '100%', borderRadius: 8, background: theme.colors.primaryDeep}} />
                </div>
                <div style={{marginTop: 14, display: 'flex', justifyContent: 'space-between', fontFamily: theme.fonts.mono, fontSize: 21, color: theme.colors.textMute}}>
                  <span>rendering frames</span>
                  <span style={{fontVariantNumeric: 'tabular-nums'}}>{frames} / 200</span>
                </div>
              </div>
              <div
                style={{
                  width: 440,
                  height: 148,
                  borderRadius: 22,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 18,
                  background: saved > 0.3 ? 'rgba(74,222,128,0.12)' : 'rgba(51,65,85,0.4)',
                  border: `1.5px solid ${saved > 0.3 ? theme.colors.ok + 'aa' : theme.colors.surface2}`,
                  transform: `scale(${interpolate(saved, [0, 1], [1, 1.03])})`,
                }}
              >
                {saved > 0.3 ? <CheckIcon size={44} /> : <FilmIcon size={44} color={theme.colors.textMute} />}
                <div>
                  <div style={{fontFamily: theme.fonts.sans, fontWeight: 700, fontSize: 28, color: saved > 0.3 ? theme.colors.ok : theme.colors.textDim}}>{saved > 0.3 ? 'GIF saved' : 'Exporting…'}</div>
                  <div style={{fontFamily: theme.fonts.mono, fontSize: 20, color: theme.colors.textMute, marginTop: 4}}>run_vector_add.gif</div>
                </div>
              </div>
            </div>
          </Entrance>
        </div>
      </SceneShell>
      <Sfx name="whoosh" at={2} volume={0.3} />
      <Sfx name="pop" at={w1} volume={0.4} />
      <Sfx name="pop" at={w2} volume={0.4} />
      <Sfx name="pop" at={w3} volume={0.4} />
      <Sfx name="riser" at={ex} volume={0.28} />
      <Sfx name="shimmer" at={gifW + 14} volume={0.4} />
    </AbsoluteFill>
  );
};
