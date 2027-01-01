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
  // The zones round the coast (frontline/near/zones.ts), each with a light of its own.
  f_eastwood: { haze: '#e0b684', mid: '#c9bd9e', high: '#6f93a8', cloud: '#ffe6b8', under: '#a5846a', sun: '#ffc981', sky: '#d2c2a4', soil: '#a0632c', sunI: 4.6, hemiI: 2.4, cover: 0.34, sight: 6400, mist: 1700, mistTop: 122, keep: 1, tint: '#fbeed6', gold: 1, motes: 0.7, beams: 0.9, wind: 0.6 },
  f_eastrim: { haze: '#d8b68c', mid: '#bdb8a4', high: '#678ba4', cloud: '#fbe2ba', under: '#9c826c', sun: '#ffce8c', sky: '#cabfa8', soil: '#8f6434', sunI: 4.3, hemiI: 2.4, cover: 0.38, sight: 5600, mist: 1100, mistTop: 250, keep: 0.98, tint: '#f7ebd6', gold: 1, motes: 0.4, beams: 0.8, wind: 1.0 },
  f_moor: { haze: '#c9bccb', mid: '#8fa6d0', high: '#3f62a8', cloud: '#fff4e6', under: '#736c88', sun: '#ffe6b8', sky: '#a9b6dc', soil: '#80606e', sunI: 4.9, hemiI: 2.5, cover: 0.56, sight: 8200, mist: 3600, mistTop: 50, keep: 0.96, tint: '#f2ecee', motes: 0, wind: 1.8, patches: 1 },
  f_moorhigh: { haze: '#c4bbcc', mid: '#8a9fca', high: '#3c5ca0', cloud: '#fff0e2', under: '#6c6784', sun: '#ffe2b4', sky: '#a5b2da', soil: '#825a78', sunI: 4.7, hemiI: 2.5, cover: 0.58, sight: 7600, mist: 3600, mistTop: 180, keep: 0.94, tint: '#f0eaee', motes: 0, wind: 1.9, patches: 1 },
  f_westcape: { haze: '#bdc8c8', mid: '#a0b2bc', high: '#5a7d98', cloud: '#eef0ec', under: '#7c888e', sun: '#fff0d6', sky: '#b4c4cc', soil: '#6a7258', sunI: 3.4, hemiI: 2.7, cover: 0.64, sight: 4200, mist: 1300, mistTop: 40, keep: 0.82, tint: '#e6ebe6', motes: 0, beams: 0.5, wind: 1.4 },
  f_westshore: { haze: '#c6cecc', mid: '#a8b8be', high: '#6286a0', cloud: '#f2f2ec', under: '#838e92', sun: '#fff2da', sky: '#bccace', soil: '#86806e', sunI: 3.5, hemiI: 2.8, cover: 0.7, sight: 3400, mist: 700, mistTop: 12, keep: 0.8, tint: '#e9ebe4', motes: 0, beams: 0.5, wind: 1.5 },
  f_southcape: { haze: '#cfd8d6', mid: '#9dbfd2', high: '#2f6ca8', cloud: '#fdf8ec', under: '#9aa6b0', sun: '#fff0ca', sky: '#bcd4e6', soil: '#a49a78', sunI: 4.0, hemiI: 2.7, cover: 0.34, sight: 5400, mist: 2200, mistTop: 16, keep: 0.94, tint: '#f3f0e4', motes: 0, wind: 1.6 },
  f_larder: { haze: '#c9d6c8', mid: '#a3c0c4', high: '#4a83b0', cloud: '#fbf6e8', under: '#97a3a8', sun: '#fff0c8', sky: '#b8d2dc', soil: '#7c8a4c', sunI: 4.0, cover: 0.42, sight: 4200, mist: 1500, mistTop: 22, keep: 0.94, tint: '#f1f1e0', motes: 0.4, wind: 0.9 },
};
