import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {theme} from '../theme';
import {Card, Entrance, SceneShell, Sfx} from '../components/ui';
import {scenes, wf} from '../timeline';

const cl = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

// examples/odd_even_sort.tgpu (trimmed) — [text, kind]
const CODE: {t: string; c?: string}[] = [
  {t: 'SET R0, 0', c: '; phase_counter'},
  {t: 'SET R1, 16', c: '; num_phases'},
  {t: 'SET R3, 0', c: '; parity'},
  {t: 'loop_phase:'},
  {t: '  MUL R4, R7, 2'},
  {t: '  ADD R5, R4, R3'},
  {t: '  ADD R6, R5, 1'},
  {t: '  CSWAP R5, R6'},
  {t: '  SYNC'},
  {t: '  ADD R3, R3, 1'},
  {t: '  BNE R3, 2, noreset'},
  {t: '  SET R3, 0'},
  {t: 'noreset:'},
  {t: '  ADD R0, R0, 1'},
  {t: '  BNE R0, R1, loop_phase'},
];
const OPS = ['SET', 'ADD', 'MUL', 'LD', 'ST', 'JMP', 'BNE', 'BEQ', 'SYNC', 'CSWAP', 'SHLD', 'SHST'];

const Line: React.FC<{text: string; comment?: string; chars: number}> = ({text, comment, chars}) => {
  const full = text + (comment ? '   ' + comment : '');
  const shown = full.slice(0, chars);
  const ml = shown.length;
  // tokenise the visible part
  const isLabel = /^[a-z_]+:$/.test(text.trim());
  const m = text.match(/^(\s*)([A-Z]+)(.*)$/);
  const parts: React.ReactNode[] = [];
  let used = 0;
  const push = (s: string, color: string, key: string) => {
    if (used >= ml || !s) return;
    const piece = s.slice(0, ml - used);
    used += piece.length;
    parts.push(<span key={key} style={{color}}>{piece}</span>);
  };
  if (isLabel) push(text, theme.colors.ok, 'l');
  else if (m) {
    push(m[1], theme.colors.text, 'i');
    push(m[2], theme.colors.accent, 'o');
    const rest = m[3];
    const bits = rest.split(/(R\d+|\d+|loop_phase|noreset)/);
    bits.forEach((b, k) => {
      if (/^R\d+$/.test(b)) push(b, theme.colors.blue, 'r' + k);
      else if (/^\d+$/.test(b)) push(b, theme.colors.primary, 'n' + k);
      else if (b === 'loop_phase' || b === 'noreset') push(b, theme.colors.ok, 't' + k);
      else push(b, theme.colors.textDim, 'p' + k);
    });
  }
  if (comment) {
    used = Math.max(used, text.length);
    const cs = shown.slice(text.length);
    if (cs) parts.push(<span key="c" style={{color: theme.colors.textMute}}>{cs}</span>);
  }
  return <>{parts}</>;
};

export const S3: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const dur = scenes[2].dur;

  // which instruction is "spoken" → code line + chip highlight
  const cues: {f: number; op: string[]; line: number}[] = [
    {f: wf('s3', 'set'), op: ['SET'], line: 0},
    {f: wf('s3', 'add'), op: ['ADD'], line: 5},
    {f: wf('s3', 'load'), op: ['LD'], line: -1},
    {f: wf('s3', 'store'), op: ['ST'], line: -1},
    {f: wf('s3', 'branch'), op: ['JMP', 'BNE', 'BEQ'], line: 10},
    {f: wf('s3', 'sync'), op: ['SYNC'], line: 8},
  ];
  const act = [...cues].reverse().find((c) => frame >= c.f - 1);
  const afterOps = frame > wf('s3', 'sync') + 26;
  const activeLine = afterOps ? -1 : act ? act.line : -1;
  const activeOps = afterOps ? [] : act ? act.op : [];

  const typeStart = 6;
  const lineP = (i: number) => {
    const s = typeStart + i * 3.6;
    return Math.floor(interpolate(frame, [s, s + 9], [0, 40], {...cl}));
  };

  // thread tiles
  const tStart = wf('s3', 'every') - 4;
  const ownRegs = wf('s3', 'own') - 6;
  const sameP = interpolate(frame, [tStart + 24, tStart + 40], [0, 1], cl);

  const stepPulse = Math.max(0, 1 - ((frame - tStart) % 20) / 20);

  return (
    <AbsoluteFill>
      <SceneShell dur={dur}>
        {/* code window */}
        <div style={{position: 'absolute', left: 96, top: 86, width: 940}}>
          <Entrance delay={0} y={50} config={theme.spring.smooth}>
            <Card title="odd_even_sort.tgpu" mono style={{height: 800}} right={<span style={{fontFamily: theme.fonts.mono, fontSize: 18, color: theme.colors.textMute}}>kernel · SIMT</span>}>
              <div style={{padding: '22px 0', position: 'relative', flex: 1}}>
                {/* highlight bar */}
                {activeLine >= 0 && (
                  <div
                    style={{
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      top: 22 + activeLine * 46,
                      height: 46,
                      background: `linear-gradient(90deg, ${theme.colors.primaryDeep}55, ${theme.colors.primaryDeep}0f)`,
                      borderLeft: `4px solid ${theme.colors.primary}`,
                    }}
                  />
                )}
                {CODE.map((l, i) => (
                  <div key={i} style={{display: 'flex', height: 46, alignItems: 'center', fontFamily: theme.fonts.mono, fontSize: 29, fontWeight: 500, whiteSpace: 'pre'}}>
                    <div style={{width: 74, textAlign: 'right', paddingRight: 24, color: theme.colors.textMute, opacity: 0.55, fontSize: 22}}>{i + 1}</div>
                    <div>
                      <Line text={l.t} comment={l.c} chars={lineP(i)} />
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </Entrance>
        </div>

        {/* right column */}
        <div style={{position: 'absolute', left: 1090, top: 86, width: 734}}>
          <Entrance delay={wf('s3', 'assembly') - 8} y={30}>
            <div style={{fontFamily: theme.fonts.sans, fontWeight: 700, fontSize: 22, letterSpacing: '0', color: theme.colors.textMute, marginBottom: 18}}>Instruction set</div>
          </Entrance>
          <div style={{display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14}}>
            {OPS.map((op, i) => {
              const on = activeOps.includes(op);
              const p = spring({frame: frame - (wf('s3', 'assembly') - 4 + i * 3), fps, config: theme.spring.snappy});
              const glow = on ? 1 : 0;
              return (
                <div
                  key={op}
                  style={{
                    height: 74,
                    borderRadius: 18,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: theme.fonts.mono,
                    fontWeight: 700,
                    fontSize: 25,
                    color: on ? '#fff' : theme.colors.textDim,
                    background: on ? theme.colors.primaryDeep : 'rgba(30,41,59,0.7)',
                    border: `1px solid ${on ? theme.colors.primary : theme.colors.surface2}`,
                    boxShadow: on ? theme.glow(theme.colors.primaryDeep, 0.4) : undefined,
                    opacity: p,
                    transform: `translateY(${interpolate(p, [0, 1], [22, 0])}px) scale(${interpolate(p, [0, 1], [0.9, 1]) * (1 + glow * 0.05)})`,
                  }}
                >
                  {op}
                </div>
              );
            })}
          </div>

          <div style={{marginTop: 44}}>
            <Entrance delay={tStart - 8} y={30}>
              <div style={{display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 18}}>
                <div style={{fontFamily: theme.fonts.sans, fontWeight: 700, fontSize: 22, letterSpacing: '0', color: theme.colors.textMute}}>One program, eight threads</div>
                <div style={{fontFamily: theme.fonts.mono, fontWeight: 700, fontSize: 22, color: theme.colors.primary, opacity: sameP}}>PC → line 8</div>
              </div>
            </Entrance>
            <div style={{display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16}}>
              {Array.from({length: 8}).map((_, t) => {
                const p = spring({frame: frame - (tStart + t * 4), fps, config: theme.spring.snappy});
                const regP = spring({frame: frame - (ownRegs + t * 3), fps, config: theme.spring.smooth});
                return (
                  <div
                    key={t}
                    style={{
                      borderRadius: 18,
                      padding: '22px 20px 24px',
                      background: 'rgba(30,41,59,0.72)',
                      border: `1px solid ${theme.colors.surface2}`,
                      opacity: p,
                      transform: `translateY(${interpolate(p, [0, 1], [24, 0])}px) scale(${interpolate(p, [0, 1], [0.92, 1])})`,
                      boxShadow: sameP > 0.5 ? `inset 0 0 0 1px ${theme.colors.ok}${Math.round(stepPulse * 120 + 40).toString(16).padStart(2, '0')}` : undefined,
                    }}
                  >
                    <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                      <span style={{fontFamily: theme.fonts.sans, fontWeight: 700, fontSize: 24, color: theme.colors.text}}>T{t}</span>
                      <span style={{width: 12, height: 12, borderRadius: 6, background: theme.colors.ok, opacity: 0.35 + stepPulse * 0.65, boxShadow: `0 0 ${stepPulse * 14}px ${theme.colors.ok}`}} />
                    </div>
                    <div style={{marginTop: 8, fontFamily: theme.fonts.mono, fontSize: 21, color: theme.colors.textDim}}>
                      R7 = <span style={{color: theme.colors.blue, fontWeight: 700}}>{t}</span>
                    </div>
                    {/* mini register bars: each thread owns different values */}
                    <div style={{display: 'flex', gap: 5, marginTop: 16, height: 52, alignItems: 'flex-end'}}>
                      {Array.from({length: 6}).map((__, r) => {
                        const v = 0.25 + 0.75 * Math.abs(Math.sin((t + 1) * (r + 2) * 1.7));
                        return <div key={r} style={{flex: 1, height: 52 * v * regP + 4, borderRadius: 3, background: r === 5 ? theme.colors.primary : theme.colors.primaryDeeper, opacity: 0.4 + 0.6 * regP}} />;
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </SceneShell>
      <Sfx name="whoosh" at={2} volume={0.3} />
      {cues.map((c, i) => (
        <Sfx key={i} name="tick" at={c.f - 2} volume={0.45} />
      ))}
      <Sfx name="pop" at={tStart} volume={0.4} />
      <Sfx name="shimmer" at={ownRegs} volume={0.25} />
    </AbsoluteFill>
  );
};
