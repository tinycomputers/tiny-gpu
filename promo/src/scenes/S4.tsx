import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import sim from '../data/sim.json';
import {theme} from '../theme';
import {Card, Entrance, PlayIcon, SceneShell, Sfx, StepIcon, UndoIcon} from '../components/ui';
import {ColorBar, Heat, cm, CmapName} from '../components/Heat';
import {scenes, wf} from '../timeline';

const cl = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const S = sim.sort;
const CYC = S.cycles; // 40 real cycles

// registers: rows = thread*8+reg, cols = cycle
const REG: number[][] = [];
for (let t = 0; t < S.threads; t++) for (let r = 0; r < 8; r++) REG.push(S.registers.map((c) => (c as number[][])[t][r]));
const MEM: number[][] = [];
for (let i = 0; i < S.window; i++) MEM.push(S.memory.map((row) => row[i]));
const PC: number[][] = [];
for (let t = 0; t < S.threads; t++) PC.push(S.pc.map((row) => row[t]));

const mm = (m: number[][]) => {
  let lo = Infinity, hi = -Infinity;
  m.forEach((r) => r.forEach((v) => { lo = Math.min(lo, v); hi = Math.max(hi, v); }));
  return [lo, hi];
};
const [regLo, regHi] = mm(REG);
const [memLo, memHi] = mm(MEM);
const [pcLo, pcHi] = mm(PC);

const PLOT_W = 930;

const Panel: React.FC<{title: string; ylabel: string; cmap: CmapName; h: number; lo: number; hi: number; hot: number; children: React.ReactNode}> = ({title, ylabel, cmap, h, lo, hi, hot, children}) => (
  <div style={{position: 'relative'}}>
    <div style={{textAlign: 'center', fontFamily: theme.fonts.sans, fontWeight: 600, fontSize: 21, color: theme.colors.textSoft, marginBottom: 8}}>{title}</div>
    <div style={{display: 'flex', alignItems: 'center', gap: 14}}>
      <div style={{width: 24, height: h, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
        <div style={{transform: 'rotate(-90deg)', whiteSpace: 'nowrap', fontFamily: theme.fonts.sans, fontSize: 15, color: theme.colors.textMute}}>{ylabel}</div>
      </div>
      <div
        style={{
          borderRadius: 8,
          outline: hot > 0.02 ? `3px solid ${theme.colors.primary}` : '3px solid transparent',
          boxShadow: undefined,
          outlineOffset: 6,
        }}
      >
        {children}
      </div>
      <ColorBar cmap={cmap} height={h} lo={lo} hi={hi} />
    </div>
  </div>
);

const Callout: React.FC<{title: string; desc: string; cmap: CmapName; f: number; idx: number}> = ({title, desc, cmap, f, idx}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = spring({frame: frame - (f - 14), fps, config: theme.spring.smooth});
  const on = spring({frame: frame - f, fps, config: theme.spring.snappy});
  const off = interpolate(frame, [f + 56, f + 70], [0, 1], {...cl});
  const hot = on * (1 - off);
  return (
    <div
      style={{
        borderRadius: 24,
        padding: '22px 26px',
        background: 'rgba(30,41,59,0.7)',
        border: `1px solid ${hot > 0.2 ? theme.colors.primary : theme.colors.surface2}`,
        boxShadow: hot > 0.2 ? theme.glow(theme.colors.primaryDeep, 0.35) : undefined,
        opacity: p,
        transform: `translateX(${interpolate(p, [0, 1], [60, 0])}px) scale(${1 + hot * 0.025})`,
      }}
    >
      <div style={{display: 'flex', alignItems: 'center', gap: 14}}>
        <div style={{fontFamily: theme.fonts.mono, fontWeight: 700, fontSize: 20, color: theme.colors.primary}}>0{idx}</div>
        <div style={{fontFamily: theme.fonts.sans, fontWeight: 700, fontSize: 31, color: theme.colors.text}}>{title}</div>
      </div>
      <div style={{marginTop: 10, fontFamily: theme.fonts.sans, fontSize: 22, color: theme.colors.textDim, lineHeight: 1.35}}>{desc}</div>
      <div style={{marginTop: 16, height: 12, borderRadius: 6, background: theme.colors.primaryDeep}} />
    </div>
  );
};

export const S4: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const dur = scenes[3].dur;
  const run = wf('s4', 'run');
  const t0 = run + 6;
  const tEnd = wf('s4', 'heatmaps') + 18;
  const prog = interpolate(frame, [t0, tEnd], [0, CYC - 1], {...cl, easing: theme.ease.inOut});
  const cycle = Math.floor(prog);
  const press = spring({frame: frame - run, fps, config: {damping: 14, stiffness: 260}});
  const pressed = interpolate(press, [0, 0.4, 1], [0, 1, 0], cl);
  const hotOf = (f: number) => {
    const a = spring({frame: frame - f, fps, config: theme.spring.snappy});
    return a * (1 - interpolate(frame, [f + 56, f + 70], [0, 1], cl));
  };
  const hReg = hotOf(wf('s4', 'registers'));
  const hMem = hotOf(wf('s4', 'memory'));
  const hPc = hotOf(wf('s4', 'program'));
  const done = cycle >= CYC - 1;
  return (
    <AbsoluteFill>
      <SceneShell dur={dur}>
        <div style={{position: 'absolute', left: 96, top: 86, width: 1180}}>
          <Entrance delay={0} y={50}>
            <Card title="tinygpu_run.gif  ·  odd_even_sort" style={{height: 800}} right={<span style={{fontFamily: theme.fonts.mono, fontSize: 18, color: theme.colors.textMute}}>8 threads × 8 regs</span>}>
              <div style={{padding: '20px 26px 0 22px', display: 'flex', flexDirection: 'column', gap: 26}}>
                <Panel title="Registers over time (threads × regs)" ylabel="Thread × Reg" cmap="inferno" h={236} lo={regLo} hi={regHi} hot={hReg}>
                  <Heat data={REG} reveal={prog} cmap="inferno" width={PLOT_W} height={236} min={regLo} max={regHi} cols={CYC} />
                </Panel>
                <Panel title={`Memory over time (up to cycle ${Math.max(0, cycle)})`} ylabel="Memory index" cmap="plasma" h={156} lo={memLo} hi={memHi} hot={hMem}>
                  <Heat data={MEM} reveal={prog} cmap="plasma" width={PLOT_W} height={156} min={memLo} max={memHi} cols={CYC} />
                </Panel>
                <Panel title="Program Counter (per-thread)" ylabel="Thread" cmap="viridis" h={84} lo={pcLo} hi={pcHi} hot={hPc}>
                  <Heat data={PC} reveal={prog} cmap="viridis" width={PLOT_W} height={84} min={pcLo} max={pcHi} cols={CYC} />
                </Panel>
              </div>
            </Card>
          </Entrance>
        </div>

        <div style={{position: 'absolute', left: 1316, top: 86, width: 508, display: 'flex', flexDirection: 'column', gap: 18}}>
          {/* controls — same as docs simulation panel */}
          <Entrance delay={6} y={40}>
            <div style={{borderRadius: 24, padding: 22, background: 'rgba(30,41,59,0.78)', border: `1px solid ${theme.colors.surface2}`}}>
              <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12}}>
                {[{i: <StepIcon size={24} color={theme.colors.textSoft} />, t: 'Step'}, {i: <UndoIcon size={24} color={theme.colors.textSoft} />, t: 'Reset'}].map((b) => (
                  <div key={b.t} style={{height: 58, borderRadius: 16, background: theme.colors.surface2, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, fontFamily: theme.fonts.sans, fontWeight: 600, fontSize: 23, color: theme.colors.textSoft}}>
                    {b.i}
                    {b.t}
                  </div>
                ))}
              </div>
              <div
                style={{
                  marginTop: 12,
                  height: 66,
                  borderRadius: 16,
                  background: theme.colors.primaryDeep,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 14,
                  fontFamily: theme.fonts.sans,
                  fontWeight: 700,
                  fontSize: 26,
                  color: '#fff',
                  transform: `scale(${1 - pressed * 0.05})`,
                  boxShadow: `0 10px 30px ${theme.colors.primaryDeep}${pressed > 0.3 || frame >= run ? '66' : '33'}`,
                }}
              >
                <PlayIcon size={26} />
                Auto Run
              </div>
              <div style={{marginTop: 18, display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontFamily: theme.fonts.sans, fontSize: 22, color: theme.colors.textDim}}>
                <span>Cycle</span>
                <span style={{fontFamily: theme.fonts.mono, fontWeight: 700, color: done ? theme.colors.ok : theme.colors.primary, background: 'rgba(79,70,229,0.18)', padding: '4px 14px', borderRadius: 8, fontVariantNumeric: 'tabular-nums'}}>
                  {frame < run ? 'IDLE' : `${Math.max(0, cycle)} / ${CYC - 1}`}
                </span>
              </div>
            </div>
          </Entrance>
          <Callout title="Registers" desc="Every thread's R0–R7, cycle by cycle." cmap="inferno" f={wf('s4', 'registers')} idx={1} />
          <Callout title="Memory" desc="Global memory — watch values change." cmap="plasma" f={wf('s4', 'memory')} idx={2} />
          <Callout title="Program Counter" desc="Where each thread is in the kernel." cmap="viridis" f={wf('s4', 'program')} idx={3} />
        </div>
      </SceneShell>
      <Sfx name="whoosh" at={2} volume={0.3} />
      <Sfx name="pop" at={run - 2} volume={0.5} />
      <Sfx name="riser" at={run + 4} volume={0.28} />
      <Sfx name="tick" at={wf('s4', 'registers') - 2} volume={0.4} />
      <Sfx name="tick" at={wf('s4', 'memory') - 2} volume={0.4} />
      <Sfx name="tick" at={wf('s4', 'program') - 2} volume={0.4} />
    </AbsoluteFill>
  );
};
