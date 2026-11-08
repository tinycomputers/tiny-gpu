import React from 'react';
import {AbsoluteFill, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Audio} from '@remotion/media';
import {theme} from '../theme';
import {TRANS} from '../timeline';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/** Spring progress 0→1 starting at `delay` (scene-local frames). */
export const useSpring = (delay = 0, config: Record<string, number> = theme.spring.smooth) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return spring({frame: frame - delay, fps, config});
};

/** Premium entrance: opacity + rise + scale (+ soft blur-in). */
export const Entrance: React.FC<{
  delay?: number;
  y?: number;
  x?: number;
  from?: number;
  config?: Record<string, number>;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({delay = 0, y = 36, x = 0, from = 0.94, config = theme.spring.smooth, style, children}) => {
  const p = useSpring(delay, config);
  return (
    <div
      style={{
        opacity: interpolate(p, [0, 0.6], [0, 1], clamp),
        transform: `translate(${interpolate(p, [0, 1], [x, 0])}px, ${interpolate(p, [0, 1], [y, 0])}px) scale(${interpolate(p, [0, 1], [from, 1])})`,
        filter: p > 0.995 ? undefined : `blur(${interpolate(p, [0, 1], [8, 0], clamp)}px)`,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/** Scene wrapper: scale-through + soft blur on exit (faster than entrances). */
export const SceneShell: React.FC<{dur: number; children: React.ReactNode; exit?: boolean}> = ({dur, children, exit = true}) => {
  const frame = useCurrentFrame();
  const t = exit ? interpolate(frame, [dur - TRANS, dur - 1], [0, 1], {...clamp, easing: theme.ease.in}) : 0;
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        transform: t > 0 ? `scale(${1 + t * 0.035})` : undefined,
        filter: t > 0.02 ? `blur(${t * 5}px)` : undefined,
      }}
    >
      {children}
    </div>
  );
};

/** One-shot sound effect, scene-local, placed `at` frames in. */
export const Sfx: React.FC<{name: string; at: number; volume?: number}> = ({name, at, volume = 0.5}) => (
  <Sequence from={Math.max(0, at)} layout="none">
    <Audio src={staticFile(`sfx/${name}.wav`)} volume={volume} />
  </Sequence>
);

/* ---------- icons (SVG, theme-coloured; no emoji) ---------- */
type IconProps = {size?: number; color?: string; stroke?: number};
const svg = (size: number, children: React.ReactNode) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{display: 'block'}}>
    {children}
  </svg>
);
export const ChipIcon: React.FC<IconProps> = ({size = 32, color = '#fff', stroke = 1.8}) =>
  svg(
    size,
    <g stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
      <rect x="6" y="6" width="12" height="12" rx="2" />
      <rect x="9.5" y="9.5" width="5" height="5" rx="1" fill={color} stroke="none" />
      <path d="M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3" />
    </g>,
  );
export const PlayIcon: React.FC<IconProps> = ({size = 28, color = '#fff'}) =>
  svg(size, <path d="M7 4.8v14.4a1 1 0 0 0 1.5.86l12-7.2a1 1 0 0 0 0-1.72l-12-7.2A1 1 0 0 0 7 4.8Z" fill={color} />);
export const StepIcon: React.FC<IconProps> = ({size = 28, color = '#fff'}) =>
  svg(size, <path d="M5 5v14l10-7L5 5Zm12 0h2.5v14H17V5Z" fill={color} />);
export const UndoIcon: React.FC<IconProps> = ({size = 28, color = '#fff', stroke = 2}) =>
  svg(size, <path d="M4 9h11a5 5 0 0 1 0 10H8M4 9l4-4M4 9l4 4" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" />);
export const ChevronDown: React.FC<IconProps> = ({size = 24, color = '#94a3b8', stroke = 2.4}) =>
  svg(size, <path d="m6 9 6 6 6-6" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" />);
export const CheckIcon: React.FC<IconProps> = ({size = 28, color = theme.colors.ok, stroke = 3}) =>
  svg(size, <path d="m5 12.5 4.5 4.5L19 7.5" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" />);
export const SlidersIcon: React.FC<IconProps> = ({size = 28, color = theme.colors.primaryDeep, stroke = 2}) =>
  svg(
    size,
    <g stroke={color} strokeWidth={stroke} strokeLinecap="round">
      <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
      <circle cx="15" cy="7" r="2" />
      <circle cx="9" cy="17" r="2" />
    </g>,
  );
export const FilmIcon: React.FC<IconProps> = ({size = 28, color = theme.colors.accent, stroke = 1.8}) =>
  svg(
    size,
    <g stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
      <rect x="4" y="4" width="16" height="16" rx="2" />
      <path d="M8 4v16M16 4v16M4 9h4M4 15h4M16 9h4M16 15h4" />
    </g>,
  );
export const GithubIcon: React.FC<IconProps> = ({size = 32, color = '#fff'}) =>
  svg(
    size,
    <path
      fill={color}
      d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.15-1.11-1.46-1.11-1.46-.9-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.9 1.52 2.34 1.08 2.9.83.09-.65.35-1.08.63-1.33-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.64 0 0 .84-.27 2.75 1.02a9.5 9.5 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.37.2 2.39.1 2.64.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.69-4.57 4.93.36.31.68.92.68 1.85v2.74c0 .27.18.58.69.48A10 10 0 0 0 12 2Z"
    />,
  );
export const StarIcon: React.FC<IconProps> = ({size = 28, color = '#fbbf24'}) =>
  svg(size, <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z" fill={color} />);

/** TinyGPU mark: indigo rounded tile with a microchip — same glyph as the docs nav. */
export const Logo: React.FC<{size?: number; glow?: boolean}> = ({size = 120, glow = true}) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: size * 0.26,
      background: theme.colors.primaryDeep,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      boxShadow: glow ? theme.glow(theme.colors.primaryDeep, size / 140) : undefined,
      border: '1px solid rgba(255,255,255,0.22)',
    }}
  >
    <ChipIcon size={size * 0.58} />
  </div>
);

export const Wordmark: React.FC<{size?: number}> = ({size = 120}) => (
  <div style={{fontFamily: theme.fonts.sans, fontWeight: 800, fontSize: size, letterSpacing: '-0.04em', lineHeight: 1, color: theme.colors.text}}>
    Tiny
    <span style={{color: theme.colors.primary}}>GPU</span>
  </div>
);

/** Uppercase tracked pill, like the docs "PROJECT RETROSPECTIVE" badge. */
export const Pill: React.FC<{children: React.ReactNode; color?: string; size?: number; style?: React.CSSProperties}> = ({
  children,
  color = theme.colors.primary,
  size = 24,
  style,
}) => (
  <div
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 12,
      padding: `${size * 0.42}px ${size * 0.95}px`,
      borderRadius: 999,
      background: theme.colors.surface,
      border: `1px solid ${theme.colors.surface2}`,
      color,
      fontFamily: theme.fonts.sans,
      fontWeight: 600,
      fontSize: size,
      letterSpacing: '0.12em',
      
      ...style,
    }}
  >
    {children}
  </div>
);

/** Window / card in the docs-site style (slate-800 surface, slate-700 border, rounded-2xl). */
export const Card: React.FC<{
  style?: React.CSSProperties;
  title?: React.ReactNode;
  right?: React.ReactNode;
  children?: React.ReactNode;
  mono?: boolean;
}> = ({style, title, right, children, mono}) => (
  <div
    style={{
      background: `${theme.colors.surface}`,
      border: `1px solid ${theme.colors.surface2}`,
      borderRadius: 28,
      boxShadow: '0 30px 60px -30px rgba(0,0,0,0.8)',
      overflow: 'hidden',
      display: 'flex',
      flexDirection: 'column',
      ...style,
    }}
  >
    {title !== undefined && (
      <div
        style={{
          height: 64,
          flex: 'none',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 26px',
          borderBottom: `1px solid ${theme.colors.border}`,
          background: 'rgba(2,6,23,0.35)',
        }}
      >
        <div style={{display: 'flex', alignItems: 'center', gap: 20}}>
                    <div
            style={{
              fontFamily: mono ? theme.fonts.mono : theme.fonts.sans,
              fontSize: 22,
              fontWeight: mono ? 500 : 600,
              color: theme.colors.textDim,
            }}
          >
            {title}
          </div>
        </div>
        {right}
      </div>
    )}
    {children}
  </div>
);

/** Mask reveal: text rises out of its own clipped line box, resolving from a slight blur and tilt. */
export const MaskWord: React.FC<{delay?: number; children: React.ReactNode; style?: React.CSSProperties; config?: Record<string, number>}> = ({
  delay = 0,
  children,
  style,
  config = theme.spring.snappy,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = spring({frame: frame - delay, fps, config});
  return (
    <span style={{display: 'inline-block', overflow: 'hidden', padding: '0.1em 0.06em', margin: '-0.1em -0.06em', verticalAlign: 'top', ...style}}>
      <span
        style={{
          display: 'inline-block',
          transform: `translateY(${interpolate(p, [0, 1], [110, 0], clamp)}%) rotate(${interpolate(p, [0, 1], [5, 0], clamp)}deg)`,
          transformOrigin: '0% 100%',
          filter: p > 0.995 ? undefined : `blur(${interpolate(p, [0, 1], [6, 0], clamp)}px)`,
        }}
      >
        {children}
      </span>
    </span>
  );
};

/** One-shot light sweep across a parent with position: relative and overflow: hidden. */
export const Sheen: React.FC<{at: number; dur?: number}> = ({at, dur = 34}) => {
  const frame = useCurrentFrame();
  const x = interpolate(frame, [at, at + dur], [-40, 140], {...clamp, easing: theme.ease.inOut});
  const o = interpolate(frame, [at, at + 8, at + dur - 8, at + dur], [0, 1, 1, 0], clamp);
  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', borderRadius: 'inherit'}}>
      <div
        style={{
          position: 'absolute',
          top: -20,
          bottom: -20,
          left: `${x}%`,
          width: '26%',
          background: 'linear-gradient(100deg, transparent, rgba(255,255,255,0.22), transparent)',
          transform: 'skewX(-18deg)',
          opacity: o,
        }}
      />
    </div>
  );
};

/** Brief luminance hit on a beat: a sharp flash that decays in ~14 frames. */
export const Flash: React.FC<{at: number; peak?: number}> = ({at, peak = 0.12}) => {
  const frame = useCurrentFrame();
  const o = interpolate(frame, [at, at + 2, at + 14], [0, peak, 0], clamp);
  return <AbsoluteFill style={{background: '#ffffff', opacity: o, pointerEvents: 'none'}} />;
};

export const clampI = clamp;
