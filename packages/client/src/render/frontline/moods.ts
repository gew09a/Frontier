import type { Mood } from '../env/continent/moods.ts';

/** The Saltmouth Coast: one country and one light, clear days by the sea. What lies in it differs from it by a shade, no more, so that nobody walks from one weather into another. */
const COAST: Partial<Mood> = { haze: '#c6d3cb', mid: '#a2bcc6', high: '#4a80ae', cloud: '#fbf6ea', under: '#98a3aa', sun: '#ffeec6', sky: '#b9d0de', soil: '#7a8450', sunI: 3.9, hemiI: 2.6, cover: 0.46, sight: 4200, mist: 1500, mistTop: 20, keep: 0.93, tint: '#f1f0e2', motes: 0.3, wind: 0.9 };
/** The light of the second world's lands, over the plain one of continent/moods.ts. A country without a line of its own has the plain one. */
export const FRONT_MOODS: Readonly<Record<string, Partial<Mood>>> = {
  f_strand: { ...COAST, cover: 0.5, wind: 1.3, motes: 0, mist: 1200, mistTop: 14 },
  f_longgrass: { ...COAST },
  f_bellows: { haze: '#a9786a', mid: '#94706a', high: '#57505f', cloud: '#c59078', under: '#50403f', sun: '#ffbd8c', sky: '#c6a69a', soil: '#a0593f', sunI: 3.2, hemiI: 2.8, cover: 0.78, sight: 2100, mist: 900, mistTop: 50, keep: 0.9, tint: '#f0ddd0', ember: 0.45, heat: 0.4, motes: 0, wind: 0.8 },
  f_underbough: { ...COAST, haze: '#b4c8b8', soil: '#6f7f46', sight: 3200, mist: 900, mistTop: 28, motes: 0.8, beams: 0.8, wind: 0.5 },
  f_shoulder: { ...COAST, haze: '#c0cfd6', high: '#4a7aa8', cover: 0.54, motes: 0, wind: 1.5, mistTop: 90 },
  f_seat: { haze: '#a08fa0', mid: '#877c98', high: '#3e3c60', cloud: '#cdb4b4', under: '#5a5068', sun: '#ffd0b0', sky: '#b0a4bc', soil: '#84705f', sunI: 3.0, hemiI: 2.7, cover: 0.72, sight: 2900, mist: 1100, mistTop: 200, keep: 0.84, tint: '#ece0e4', storm: 0.25, motes: 0, wind: 1.5 },
  f_teeth: { haze: '#cfd2cc', mid: '#a9bbc0', high: '#527892', cloud: '#eceae0', under: '#85898e', sun: '#fff0d2', sky: '#c3ccd0', soil: '#7e7a6c', sunI: 3.6, hemiI: 2.8, cover: 0.58, sight: 3200, mist: 800, mistTop: 14, keep: 0.8, tint: '#eceae2', motes: 0, wind: 1.8 },
  f_fen: { ...COAST, haze: '#bccabc', cover: 0.52, sight: 3200, mist: 600, mistTop: 12, wind: 0.6 },
  f_falls: { haze: '#a6bcc0', mid: '#86a6ae', high: '#3c6680', cloud: '#e6ece8', under: '#7a8b92', sun: '#ffeec8', sky: '#a6c0c8', soil: '#66705a', sunI: 3.2, hemiI: 2.8, cover: 0.6, sight: 2400, mist: 520, mistTop: 138, keep: 0.84, tint: '#e0eae8', motes: 0.2, beams: 0.5, wind: 0.8 },
  f_drums: { haze: '#cc9c78', mid: '#ab9088', high: '#5c6484', cloud: '#eec8a4', under: '#7c6460', sun: '#ffc48c', sky: '#c8b0a4', soil: '#a2593a', sunI: 3.8, hemiI: 2.5, cover: 0.4, sight: 3600, mist: 1300, mistTop: 165, keep: 0.92, tint: '#f5e0cc', gold: 0.6, motes: 0.3, wind: 1.6 },
  f_steps: { haze: '#cfd6b4', mid: '#a6c0b4', high: '#4f86a4', cloud: '#fbf4dc', under: '#95a094', sun: '#fff0be', sky: '#bcd2c4', soil: '#84823e', sunI: 3.9, hemiI: 2.6, cover: 0.36, sight: 3000, mist: 700, mistTop: 20, keep: 0.92, tint: '#f1f1da', motes: 0.7, wind: 0.6 },
  f_larder: { haze: '#c9d6c8', mid: '#a3c0c4', high: '#4a83b0', cloud: '#fbf6e8', under: '#97a3a8', sun: '#fff0c8', sky: '#b8d2dc', soil: '#7c8a4c', sunI: 4.0, cover: 0.42, sight: 4200, mist: 1500, mistTop: 22, keep: 0.94, tint: '#f1f1e0', motes: 0.4, wind: 0.9 },
};
