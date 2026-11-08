import {Easing} from 'remotion';
import {loadFont as loadInter} from '@remotion/google-fonts/Inter';
import {loadFont as loadMono} from '@remotion/google-fonts/JetBrainsMono';

// Same type system as the TinyGPU docs site: Inter + JetBrains Mono.
const inter = loadInter('normal', {weights: ['300', '400', '500', '600', '700', '800'], subsets: ['latin']});
const mono = loadMono('normal', {weights: ['400', '500', '700'], subsets: ['latin']});

// Palette lifted from docs/index.html (Tailwind slate + indigo + purple).
export const theme = {
  colors: {
    bg: '#0a0b0f',
    bg2: '#101217',
    surface: '#15171e',
    surface2: '#262a34',
    grid: 'rgba(148,163,184,0.055)',
    border: 'rgba(148,163,184,0.12)',
    text: '#eef0f4',
    textSoft: '#b9bfcb',
    textDim: '#838a99',
    textMute: '#596070',
    primary: '#818cf8', // indigo-400 — the one hero colour
    primaryDeep: '#4f46e5', // indigo-600
    primaryDeeper: '#4338ca',
    accent: '#a5b4fc',
    accentDeep: '#4f46e5',
    ok: '#4ade80', // "Green = Executing", as on the docs site
    blue: '#7dd3fc',
  },
  fonts: {sans: inter.fontFamily, mono: mono.fontFamily},
  ease: {
    out: Easing.bezier(0.16, 1, 0.3, 1),
    in: Easing.bezier(0.7, 0, 0.84, 0),
    inOut: Easing.bezier(0.65, 0, 0.35, 1),
  },
  spring: {
    smooth: {damping: 200},
    snappy: {damping: 20, stiffness: 200},
    bouncy: {damping: 12, stiffness: 140},
  },
  glow: (_c: string, s = 1) => `0 ${24 * s}px ${48 * s}px -20px rgba(0,0,0,0.65)`,
} as const;

export const gradText = '#818cf8';
