import type { Mood } from '../env/continent/moods.ts';

/** The light of the second world's lands, country by country, over the plain one of continent/moods.ts: low and amber, a haze that never quite lifts, and colder the higher one comes. A country without a line of its own has the plain one. */
export const FRONT_MOODS: Readonly<Record<string, Partial<Mood>>> = {
  f_strand: { haze: '#c3bba9', mid: '#a3b0b4', high: '#56748f', cloud: '#e9dfcb', under: '#7f7f86', sun: '#ffdcae', sky: '#b9c1c8', soil: '#83795f', sunI: 3.4, hemiI: 2.6, cover: 0.62, sight: 3000, mist: 900, mistTop: 26, keep: 0.8, tint: '#ece5d8', motes: 0, wind: 1.4 },
  f_longgrass: { haze: '#d8bd90', mid: '#bdb7a0', high: '#6a86a0', cloud: '#f7e3c0', under: '#97887c', sun: '#ffcf8e', sky: '#c9c2b2', soil: '#a27c4a', sunI: 3.9, cover: 0.34, sight: 4200, mist: 1500, mistTop: 18, keep: 0.92, tint: '#f7e8d0', gold: 1.2, wind: 1.3, motes: 0.5 },
  f_bellows: { haze: '#a9786a', mid: '#94706a', high: '#57505f', cloud: '#c59078', under: '#50403f', sun: '#ffbd8c', sky: '#c6a69a', soil: '#a0593f', sunI: 3.2, hemiI: 2.8, cover: 0.78, sight: 2100, mist: 900, mistTop: 50, keep: 0.9, tint: '#f0ddd0', ember: 0.45, heat: 0.4, motes: 0, wind: 0.8 },
  f_underbough: { haze: '#7f9a7c', mid: '#7f9f8e', high: '#3f6a70', cloud: '#cfd8bc', under: '#6f7f70', sun: '#ffe2a0', sky: '#97b898', soil: '#6f7f46', sunI: 3.3, hemiI: 2.6, cover: 0.52, sight: 1500, mist: 320, mistTop: 30, keep: 0.86, tint: '#dfe8d6', motes: 1, beams: 1, wind: 0.3 },
  f_shoulder: { haze: '#b4c0cc', mid: '#93a9c0', high: '#476a92', cloud: '#f2f0ec', under: '#8390a0', sun: '#ffe9cc', sky: '#b4c6dc', soil: '#818a86', sunI: 3.4, hemiI: 2.8, cover: 0.56, sight: 3800, mist: 1300, mistTop: 160, keep: 0.82, tint: '#e6e9ec', snow: 0.12, motes: 0, wind: 1.7 },
  f_seat: { haze: '#a08fa0', mid: '#877c98', high: '#3e3c60', cloud: '#cdb4b4', under: '#5a5068', sun: '#ffd0b0', sky: '#b0a4bc', soil: '#84705f', sunI: 3.0, hemiI: 2.7, cover: 0.72, sight: 2900, mist: 1100, mistTop: 200, keep: 0.84, tint: '#ece0e4', storm: 0.25, motes: 0, wind: 1.5 },
  f_larder: { haze: '#c9d6c8', mid: '#a3c0c4', high: '#4a83b0', cloud: '#fbf6e8', under: '#97a3a8', sun: '#fff0c8', sky: '#b8d2dc', soil: '#7c8a4c', sunI: 4.0, cover: 0.42, sight: 4200, mist: 1500, mistTop: 22, keep: 0.94, tint: '#f1f1e0', motes: 0.4, wind: 0.9 },
};
