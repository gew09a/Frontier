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
  f_eastwood: { haze: '#cdbfae', mid: '#a6b6c0', high: '#4f80b0', cloud: '#ffe6b8', under: '#a5846a', sun: '#ffc981', sky: '#d2c2a4', soil: '#a0632c', sunI: 4.6, hemiI: 2.4, cover: 0.34, sight: 9000, mist: 2600, mistTop: 122, keep: 1, tint: '#fbeed6', gold: 1, motes: 0.7, beams: 0.5, wind: 0.6 },
  f_eastrim: { haze: '#c9bdb0', mid: '#a2b2be', high: '#4c7cac', cloud: '#fbe2ba', under: '#9c826c', sun: '#ffce8c', sky: '#cabfa8', soil: '#8f6434', sunI: 4.3, hemiI: 2.4, cover: 0.38, sight: 7600, mist: 1800, mistTop: 250, keep: 0.98, tint: '#f7ebd6', gold: 1, motes: 0.4, beams: 0.45, wind: 1.0 },
  f_moor: { haze: '#c9bccb', mid: '#8fa6d0', high: '#3f62a8', cloud: '#fff4e6', under: '#736c88', sun: '#ffe6b8', sky: '#a9b6dc', soil: '#80606e', sunI: 5.1, hemiI: 2.7, cover: 0.48, sight: 8200, mist: 3600, mistTop: 50, keep: 0.96, tint: '#f2ecee', motes: 0, wind: 1.8, patches: 1 },
  f_moorhigh: { haze: '#c4bbcc', mid: '#8a9fca', high: '#3c5ca0', cloud: '#fff0e2', under: '#6c6784', sun: '#ffe2b4', sky: '#a5b2da', soil: '#825a78', sunI: 5.0, hemiI: 2.7, cover: 0.5, sight: 7600, mist: 3600, mistTop: 180, keep: 0.94, tint: '#f0eaee', motes: 0, wind: 1.9, patches: 1 },
  // Low cloud with the sun breaking through, and everything silver and gray under it: the other end of the year from the Southwest Cape.
  f_westcape: { haze: '#c3ccce', mid: '#8c9ca6', high: '#56697a', cloud: '#f1eee4', under: '#56616a', sun: '#ffeecb', sky: '#aebcc4', soil: '#6a7258', sunI: 3.9, hemiI: 2.9, cover: 0.74, sight: 5200, mist: 1900, mistTop: 46, keep: 0.8, tint: '#e6ebe8', motes: 0, beams: 1, wind: 1.4 },
  f_westshore: { haze: '#d2d6d2', mid: '#95a3aa', high: '#5b6d7b', cloud: '#f6f2e6', under: '#59646c', sun: '#ffefc8', sky: '#b9c6cb', soil: '#8d8878', sunI: 4.1, hemiI: 2.8, cover: 0.78, sight: 5400, mist: 1700, mistTop: 7, keep: 0.7, tint: '#e4e8e6', motes: 0, beams: 1, wind: 1.5 },
  // Wind, sun and a sky as blue as it gets: white rock and red roofs do the rest.
  f_southcape: { haze: '#cfe2ec', mid: '#7fb9e2', high: '#1c62b4', cloud: '#ffffff', under: '#a8b8c8', sun: '#fff3d4', sky: '#b4d6f2', soil: '#b0aa84', sunI: 4.5, hemiI: 2.7, cover: 0.3, sight: 7800, mist: 0, mistTop: 16, keep: 1, tint: '#fffdf4', motes: 0, wind: 1.9 },
  // Under crowns as high as hills: warm light from above, green air between the trunks, and a little haze for every hundred metres, or nobody would see how far apart they are.
  f_forest: { haze: '#c2d6a8', mid: '#a4c8b4', high: '#4f93ac', cloud: '#fbf4da', under: '#97a890', sun: '#ffe7ac', sky: '#c4dcb4', soil: '#87954c', sunI: 4.7, hemiI: 3.0, cover: 0.3, sight: 3000, mist: 1500, mistTop: 70, keep: 0.98, tint: '#f6f4e0', motes: 1, beams: 0.5, wind: 0.5 },
  f_highwood: { haze: '#c6d6b0', mid: '#a2c4b8', high: '#4b8cac', cloud: '#fbf4da', under: '#97a890', sun: '#ffe9b4', sky: '#c0d8ba', soil: '#87954c', sunI: 4.7, hemiI: 3.0, cover: 0.3, sight: 3600, mist: 1700, mistTop: 240, keep: 0.98, tint: '#f6f4e2', motes: 0.9, beams: 0.5, wind: 0.7 },
  f_larder: { haze: '#c9d6c8', mid: '#a3c0c4', high: '#4a83b0', cloud: '#fbf6e8', under: '#97a3a8', sun: '#fff0c8', sky: '#b8d2dc', soil: '#7c8a4c', sunI: 4.0, cover: 0.42, sight: 4200, mist: 1500, mistTop: 22, keep: 0.94, tint: '#f1f1e0', motes: 0.4, wind: 0.9 },
};
