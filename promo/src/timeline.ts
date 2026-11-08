import vo from './vo.json';

export const FPS = 30;
export const W = 1920;
export const H = 1080;
export const TRANS = 12; // cross-fade overlap between scenes
export const VO_OFFSET = 10; // VO starts this many frames into each scene

export const IDS = ['s1', 's2', 's3', 's4', 's5', 's6', 's7'] as const;
export type SceneId = (typeof IDS)[number];
type Word = {text: string; start: number; end: number};
const data = vo as unknown as Record<SceneId, {text: string; duration: number; words: Word[]}>;

// Scene lengths are driven by the voiceover and snapped to half-bars (40f) of the 90 BPM music bed.
export const scenes = IDS.map((id) => {
  const extra = id === 's7' ? 45 : 0;
  const dur = Math.ceil((((data[id].duration + 0.45) * FPS) + extra) / 10) * 10;
  return {id, dur, vo: data[id]};
});
export const starts: number[] = scenes.map((_, i) => scenes.slice(0, i).reduce((a, s) => a + s.dur, 0) - i * TRANS);
export const TOTAL = scenes.reduce((a, s) => a + s.dur, 0) - (scenes.length - 1) * TRANS;

/** Frame (scene-local) at which the n-th occurrence of `text` starts being spoken. */
export const wf = (id: SceneId, text: string, nth = 0): number => {
  const hits = data[id].words.filter((w) => w.text.toLowerCase() === text.toLowerCase());
  const w = hits[nth];
  if (!w) throw new Error(`word ${text} not in ${id}`);
  return Math.round(w.start * FPS) + VO_OFFSET;
};

export const voIntervals = scenes.map((s, i) => [
  starts[i] + VO_OFFSET,
  starts[i] + VO_OFFSET + Math.round(s.vo.duration * FPS),
]);
