import React from 'react';
import cmaps from '../data/cmaps.json';
import {theme} from '../theme';

export type CmapName = 'inferno' | 'plasma' | 'viridis';
const lut = cmaps as Record<CmapName, number[][]>;

/** matplotlib colour map lookup (t in 0..1) → rgb string. */
export const cm = (name: CmapName, t: number): string => {
  const L = lut[name];
  const x = Math.min(1, Math.max(0, t)) * (L.length - 1);
  const i = Math.floor(x);
  const f = x - i;
  const a = L[i];
  const b = L[Math.min(L.length - 1, i + 1)];
  return `rgb(${Math.round(a[0] + (b[0] - a[0]) * f)},${Math.round(a[1] + (b[1] - a[1]) * f)},${Math.round(a[2] + (b[2] - a[2]) * f)})`;
};

/**
 * Heatmap of `rows × cols` (row 0 drawn at the BOTTOM, like imshow origin="lower"),
 * revealing columns [0, reveal) — the same cumulative look as the exported TinyGPU GIFs.
 */
export const Heat: React.FC<{
  data: number[][]; // [row][col]
  reveal: number;
  cmap: CmapName;
  width: number;
  height: number;
  min?: number;
  max?: number;
  cols?: number;
}> = ({data, reveal, cmap, width, height, min, max, cols}) => {
  const rows = data.length;
  const nc = cols ?? data[0].length;
  let lo = min ?? Infinity;
  let hi = max ?? -Infinity;
  if (min === undefined || max === undefined) {
    for (const r of data) for (const v of r) {
      if (v < lo) lo = v;
      if (v > hi) hi = v;
    }
  }
  const cw = width / nc;
  const rh = height / rows;
  const shown = Math.max(0, Math.min(nc, Math.floor(reveal) + 1));
  const rects: React.ReactNode[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < shown; c++) {
      const t = hi === lo ? 0 : (data[r][c] - lo) / (hi - lo);
      rects.push(<rect key={r * nc + c} x={c * cw} y={(rows - 1 - r) * rh} width={cw + 0.6} height={rh + 0.6} fill={cm(cmap, t)} />);
    }
  }
  return (
    <svg width={width} height={height} style={{display: 'block', background: '#0b1020', borderRadius: 6}} shapeRendering="crispEdges">
      {rects}
    </svg>
  );
};

/** Vertical colour bar like matplotlib's, with min/max tick labels. */
export const ColorBar: React.FC<{cmap: CmapName; height: number; lo: number; hi: number; width?: number}> = ({cmap, height, lo, hi, width = 18}) => {
  const steps = 24;
  return (
    <div style={{display: 'flex', gap: 10, height}}>
      <div style={{width, height, borderRadius: 4, overflow: 'hidden', display: 'flex', flexDirection: 'column-reverse'}}>
        {Array.from({length: steps}).map((_, i) => (
          <div key={i} style={{flex: 1, background: cm(cmap, i / (steps - 1))}} />
        ))}
      </div>
      <div style={{display: 'flex', flexDirection: 'column', justifyContent: 'space-between', fontFamily: theme.fonts.mono, fontSize: 15, color: theme.colors.textMute}}>
        <span>{hi}</span>
        <span>{lo}</span>
      </div>
    </div>
  );
};
