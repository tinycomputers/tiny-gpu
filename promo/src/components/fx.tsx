import React from 'react';
import {AbsoluteFill, staticFile, useCurrentFrame} from 'remotion';
import {theme} from '../theme';

/** Layer 1 — flat slate-950 with a faint technical grid, lit from the top. */
export const Backdrop: React.FC = () => {
  const frame = useCurrentFrame();
  const shift = (frame * 0.2) % 96;
  const mask = 'radial-gradient(ellipse at 50% 40%, black 30%, transparent 78%)';
  return (
    <AbsoluteFill style={{background: theme.colors.bg}}>
      <AbsoluteFill
        style={{
          backgroundImage: `linear-gradient(${theme.colors.grid} 1px, transparent 1px), linear-gradient(90deg, ${theme.colors.grid} 1px, transparent 1px)`,
          backgroundSize: '96px 96px',
          backgroundPosition: `${shift}px ${shift * 0.5}px`,
          maskImage: mask,
          WebkitMaskImage: mask,
        }}
      />
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 60% 42% at 50% 0%, rgba(129,140,248,0.09), transparent 70%)'}} />
    </AbsoluteFill>
  );
};

/** Layer 4 — colour grade. */
export const Grade: React.FC = () => (
  <AbsoluteFill style={{pointerEvents: 'none'}}>
    <AbsoluteFill
      style={{background: 'linear-gradient(180deg, rgba(0,0,0,0.12), transparent 24%, transparent 74%, rgba(0,0,0,0.28))'}}
    />
  </AbsoluteFill>
);

/** Layer 5a — film grain (baked tile, no blend mode: cheap to render). */
export const Grain: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill
      style={{
        pointerEvents: 'none',
        backgroundImage: `url(${staticFile('grain.png')})`,
        backgroundSize: '256px',
        backgroundPosition: `${(frame * 37) % 256}px ${(frame * 71) % 256}px`,
      }}
    />
  );
};

/** Layer 5b — vignette. */
export const Vignette: React.FC = () => (
  <AbsoluteFill
    style={{
      pointerEvents: 'none',
      background: 'radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.38) 100%)',
    }}
  />
);
