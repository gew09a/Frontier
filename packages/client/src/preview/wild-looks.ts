import { alike } from '@frontier/shared';
import type { BiomeId } from '@frontier/shared';
import type { Surface } from '../render/materials/index.ts';

/** Light and soil for the dioramas only, near enough to what the continent shows (env/continent: moods.ts, grounds.ts). */
export interface WildLook {
  haze: string; high: string; sun: string; sky: string; soil: string; sunI: number; hemiI: number; near: number; far: number;
  /** How much of its colour the land keeps, and a tint. */
  keep: number; tint: string;
  /** Two soils: surface, dark and light; and how much of the second there is. */
  base: readonly [Surface, string, string]; over: readonly [Surface, string, string]; share: number;
  /** Height of the hills in metres, height of the water (none: dry), and the water's colour. */
  relief: number; water?: number; wet?: string;
  hot?: number;
}
const l = (haze: string, high: string, sun: string, sky: string, soil: string, sunI: number, hemiI: number, far: number, keep: number, tint: string, base: WildLook['base'], over: WildLook['over'], share: number, relief: number, more: Partial<WildLook> = {}): WildLook => ({ haze, high, sun, sky, soil, sunI, hemiI, near: far * 0.06, far, keep, tint, base, over, share, relief, ...more });

export const WILD_LOOKS: Readonly<Record<BiomeId, WildLook>> = alike({
  meadow: l('#c2cabb', '#5e90bc', '#ffe8bc', '#b6cade', '#847f52', 3.2, 2.6, 900, 0.86, '#e8e4d8', ['turf', '#4f6332', '#7d8644'], ['earth', '#5c4a30', '#7d6a44'], 0.12, 4),
  downs: l('#c3c8b6', '#5b8db8', '#ffe6b8', '#b6cade', '#878050', 3.2, 2.5, 1000, 0.86, '#e8e4d8', ['turf', '#64733a', '#93924f'], ['scree', '#a49c84', '#cfc8b2'], 0.1, 9),
  broadleaf: l('#a9b98f', '#6d99a8', '#fff0b8', '#b2cda6', '#7d8a4c', 3.4, 3.4, 330, 0.88, '#e4e8d8', ['leaf', '#46402a', '#6e5c34'], ['turf', '#4c5c2c', '#6c7a3a'], 0.4, 4),
  oldgrowth: l('#8fa888', '#588694', '#fff0b4', '#aacda8', '#748748', 3.3, 3.5, 260, 0.88, '#e0e8da', ['leaf', '#3c3420', '#5e4c2c'], ['moss', '#3e5226', '#66803a'], 0.55, 5),
  marsh: l('#a3a988', '#6c8587', '#f2e4ae', '#a9b8a2', '#6c6a40', 2.3, 2.7, 210, 0.76, '#dcdfc8', ['mud', '#3a3524', '#5a5238'], ['turf', '#474c2c', '#757242'], 0.6, 1.3, { water: 0.05, wet: '#2c3222' }),
  mangrove: l('#b0bda0', '#6a9aa4', '#fbecba', '#a9c6b4', '#6c6a40', 2.8, 3, 230, 0.84, '#e0e4d0', ['mud', '#403a28', '#6a604a'], ['leaf', '#3d3a24', '#5c5230'], 0.35, 1.1, { water: 0.25, wet: '#2e4a40' }),
  beach: l('#cfdad8', '#4f90bc', '#fff0cc', '#c0d6e2', '#b8a478', 3.4, 2.8, 1000, 0.92, '#ece8de', ['sand', '#b09a70', '#dcc89c'], ['scree', '#7d766a', '#a8a090'], 0.08, 2.2, { water: 0, wet: '#2f7f86' }),
  seacliff: l('#b6c4c8', '#5b84a4', '#f8ecd2', '#b4c8d8', '#74785c', 2.7, 2.7, 700, 0.8, '#e0e4e4', ['turf', '#5a653c', '#7b8552'], ['scree', '#5d6064', '#86888a'], 0.22, 7, { water: -3, wet: '#2b5560' }),
  heath: l('#b9b4ba', '#6a7f9c', '#f6dfc0', '#b4b8cc', '#75665f', 2.7, 2.6, 800, 0.84, '#e4e0e2', ['turf', '#6e5160', '#8a7560'], ['earth', '#4e4030', '#7a644a'], 0.2, 6),
  alpine: l('#c0d0da', '#4a80b4', '#fff2da', '#b8d0ea', '#7f8450', 3.4, 2.7, 1200, 0.9, '#e8ecec', ['turf', '#5e703a', '#87934e'], ['scree', '#76746e', '#a8a49a'], 0.24, 12),
  conifer: l('#8fa3a8', '#557488', '#eef0dc', '#a8c0cc', '#6b6d54', 2.8, 3.2, 260, 0.84, '#dce4e6', ['leaf', '#44341f', '#665030'], ['moss', '#4a5a2a', '#76843c'], 0.45, 7),
  taiga: l('#b9cad9', '#547fa9', '#f3efe6', '#b2cae6', '#8794a2', 2.7, 2.8, 420, 0.8, '#dde6ee', ['snow', '#c4d2e0', '#eef3f6'], ['earth', '#5a5446', '#7c705a'], 0.18, 5),
  tundra: l('#c2c8c8', '#6a8cab', '#fbe6c4', '#b8c8d8', '#8a7c5c', 2.8, 2.6, 1000, 0.88, '#e8e4e0', ['turf', '#716e4e', '#958a5e'], ['scree', '#6a6862', '#96928a'], 0.3, 4),
  glacier: l('#cfdeea', '#5b91c4', '#fbf6f0', '#c4daf2', '#a9b9c8', 2.4, 2.3, 800, 0.86, '#e4ecf4', ['snow', '#c4d6e6', '#f2f7fa'], ['ice', '#5f9cbc', '#a9d4e4'], 0.42, 6),
  scree: l('#b4bcc4', '#56779c', '#f6ecdc', '#b0c2d6', '#7a766c', 3, 2.5, 900, 0.8, '#e2e4e6', ['scree', '#69665f', '#94908a'], ['turf', '#6c6e44', '#8a8656'], 0.12, 14),
  snowpeak: l('#c8d8e8', '#4678b2', '#fff8ee', '#bcd6f4', '#a4b4c6', 2.5, 2.2, 1100, 0.86, '#e8eef4', ['snow', '#c0d2e4', '#f6f9fc'], ['scree', '#585c66', '#7e838c'], 0.16, 16),
  steppe: l('#dac69a', '#5c8fb2', '#ffd994', '#c4c8c4', '#a5834a', 3.5, 2.5, 1100, 0.94, '#efe6d4', ['turf', '#93803f', '#c7a252'], ['earth', '#80623a', '#a88650'], 0.14, 6),
  scrub: l('#d6c8a4', '#6394b4', '#ffe4b0', '#c4cccc', '#a08a5c', 3.5, 2.6, 900, 0.92, '#efe8d8', ['earth', '#927a4c', '#bfa673'], ['scree', '#a08c68', '#cbb890'], 0.3, 7),
  savanna: l('#e0c08c', '#6a94ac', '#ffd48c', '#ccc6b4', '#b07c46', 3.6, 2.5, 1000, 0.95, '#f2e6d2', ['earth', '#9c5e34', '#c4854a'], ['turf', '#a07c38', '#cca04e'], 0.5, 3),
  dunes: l('#ead7b2', '#6aa2c6', '#fff0ca', '#cfd6da', '#cda06a', 3, 2.1, 1200, 0.95, '#f4ebdc', ['sand', '#b88d54', '#d8b67a'], ['sand', '#a87c48', '#c69e64'], 0.3, 13),
  mesa: l('#e4c4a0', '#5f9ac6', '#ffe6bc', '#ccd2d6', '#c07a4e', 3.8, 2.6, 1100, 0.95, '#f4e8da', ['earth', '#9a5232', '#c4754a'], ['scree', '#a86444', '#cf8c62'], 0.3, 8),
  saltflat: l('#ece6da', '#7cb0cc', '#fff6e4', '#d8e0e6', '#d0c2ac', 3.1, 2.4, 1200, 0.92, '#f2eee8', ['salt', '#c2b8a8', '#e0d8ca'], ['mud', '#a88d78', '#cbb29c'], 0.22, 0.8),
  oasis: l('#dcd8b4', '#5fa2c6', '#fff0c6', '#c4dcd6', '#a89a5c', 3.7, 2.9, 700, 0.95, '#f0ecdc', ['turf', '#4e6d2e', '#75903f'], ['sand', '#c09a5e', '#e4c48a'], 0.38, 2.2, { water: -0.4, wet: '#1f7f80' }),
  jungle: l('#93b58c', '#5a9aa0', '#fff2b4', '#a6d2a8', '#6a8448', 3.2, 3.6, 190, 0.96, '#e4f0dc', ['leaf', '#3a3a1e', '#5e582c'], ['moss', '#35582a', '#5c8038'], 0.45, 6),
  gloam: l('#334060', '#141a34', '#8fa4e2', '#7489bc', '#454660', 1.2, 2.6, 150, 0.9, '#d2dcf2', ['leaf', '#23263a', '#383c54'], ['moss', '#1f3040', '#32505c'], 0.4, 4),
  blight: l('#a39c84', '#6f6c6c', '#efdcaa', '#a8a698', '#6c6048', 2.4, 2.6, 260, 0.8, '#e4dfd0', ['mud', '#564a3e', '#80705a'], ['turf', '#5f5a34', '#8c8248'], 0.42, 4),
  ashland: l('#8f7a70', '#4a4048', '#ffb98c', '#a59590', '#7a5a48', 2.4, 2.3, 380, 0.88, '#ecdcd4', ['snow', '#5c5656', '#86807c'], ['earth', '#3c3536', '#5a504e'], 0.42, 5),
  lavafield: l('#7a4a3a', '#2c2428', '#ffa070', '#a08080', '#a4502c', 2, 2.2, 300, 0.92, '#f0dcd0', ['lava', '#383032', '#5a5052'], ['scree', '#322c2e', '#544c4c'], 0.24, 6, { hot: 1 }),
  stormrock: l('#74839a', '#2f3c54', '#ccd8ee', '#94a9ca', '#5f6674', 2.2, 2.6, 420, 0.82, '#dbe2ec', ['scree', '#4a525e', '#70798a'], ['turf', '#55624f', '#7a866c'], 0.3, 12),
  badlands: l('#c9a88c', '#5a6a8c', '#ffd0a0', '#b8b2ba', '#a0714e', 3.3, 2.4, 800, 0.92, '#efe4d8', ['mud', '#8c6a52', '#b8937a'], ['scree', '#7e5844', '#a87c5e'], 0.35, 8),
  rift: l('#8b7aa2', '#372f68', '#f4d2f4', '#a99ccc', '#6f5c76', 2.7, 2.5, 520, 0.96, '#e6deee', ['mud', '#453c54', '#6c6080'], ['scree', '#3c3550', '#625878'], 0.4, 9),
});
