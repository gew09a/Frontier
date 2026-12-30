import type * as THREE from 'three';
import { GROWTH_KINDS, WONDER_KINDS } from '@frontier/shared';
import { carver, type Told } from '../carpentry.ts';
import { known, making, rotate, xf } from '../../../materials/geo/index.ts';
import { part } from '../prop.ts';
import { KIT, type KitId } from '../structures.ts';
import { joiner } from '../../../materials/kitPage.ts';
import { carvedPiece } from './piece.ts';
import { carve, type Age, type Solid } from './carve.ts';
import type { RawPage } from './glb.ts';
import { Heap, parts as load, wear } from './heap.ts';
import { arch, barrels, brackets, bench, cart, crates, fallen, fence, lampPost, saint, statue, stopgap, waystone, well, woodpile } from './things.ts';

/** What is put together by hand out of carved parts. Everything else goes through carve.ts, whoever built it. */
const THINGS: Readonly<Partial<Record<KitId, (h: Heap, v: number) => void>>> = { barrels, crates, cart, fence, lamp_post: lampPost, bench, statue, abbey_saint: saint };
/** What stands on a slope as well: so broad is the stone under it, a metre down into the ground. */
const ROOT: Readonly<Partial<Record<KitId, number>>> = { lamp_post: 0.42, waystone: 1.1, well: 1.7, statue: 2.3, abbey_saint: 1.25 };
/** Whose upright stones have been written on. */
const SIGNS = /_sign$|_trim$|grave|stone$|stones$|shrine|waystone|cairn|barrow|stele|menhir/;
/** What the years have done to it. Towns look after their walls; nobody has mended Thornkeep; the dead have had their houses longest. */
const AGE: readonly (readonly [RegExp, Age])[] = [[/^castle_|^throne|ruin|broken|^red_tower|burnt|_cold$|rubble/, 'ruined'], [/crypt|grave|barrow|abbey|old_|fallen|drowned|sunk|tomb/, 'sunk']];
const ageOf = (kind: string): Age => AGE.find(([r]) => r.test(kind))?.[1] ?? 'kept';
/** Landmarks are rocks and giants as often as not; and so are these. */
const WHOLE = /^wonders_|^mark_|^(f_idol|f_carved|f_asking|f_ore|f_bottle|penny_hand|faceless_lord|ear_stone|aunt_stone|tomb_guardian|angel_statue|colossus_head|temple_face)$/;
/** Blocks that stood for an arch, or for somebody. */
const STEPS: Readonly<Record<string, (S: Solid) => boolean>> = { castle_gate: (S) => (S.m.as === 'block' && S.stuff === 'ashlar' && S.lo[1] > 4.1 && S.lo[1] < 4.95 && S.hi[1] < 5.8), stone_gate: (S) => (S.m.as === 'block' && S.stuff === 'ashlar' && S.lo[1] > 4.4 && S.lo[1] < 4.95 && S.hi[1] < 5.65), abbey_tomb: (S) => S.m.as === 'loft' || S.m.as === 'rock' || (S.lo[1] > 0.88 && S.s[0] < 0.6) };
/** What a building has besides, that no block in it could say. */
function also(h: Heap, kind: string, v: number, d: 0 | 1): void {
  const TOWN = '#8b8475', KEEP = '#6b6872';
  if (kind === 'castle_gate') { arch(h, { half: 2.95, spring: 4.15, crown: 5.05, top: 5.45, deep: 2.0, c: KEEP, ruin: true }); if (!d) fallen(h, 9, (t, o) => [(t - 0.5) * 9.4, 0, (t * 7 % 1 > 0.5 ? 1 : -1) * (1.72 + o)], KEEP); }
  else if (kind === 'stone_gate') { arch(h, { half: 2.95, spring: 4.15, crown: 4.85, top: 5.25, deep: 2.1, c: TOWN }); for (const s of [-1, 1]) brackets(h, -2.8, 2.8, 7.3, 1.0, s, TOWN); }
  else if (kind === 'stone_wall') for (const s of [-1, 1]) brackets(h, -2.5, 2.5, 3.84, 0.68, s, TOWN);
  else if (kind === 'castle_wall') { if (v === 1) stopgap(h, 0.8, 2.6, 2.7, 5.2); else brackets(h, -3, 3, v ? 3.25 : 4.5, v ? 0.82 : 0.78, 1, KEEP, 0.35); if (!d) fallen(h, v === 1 ? 14 : 8, (t, o) => [(t - 0.5) * 5.8, 0, (t * 9 % 1 > 0.5 ? 1 : -1) * (0.98 + o)], KEEP); }
  else if (kind === 'castle_tower' && !d) fallen(h, v === 1 ? 13 : 8, (t, o) => [Math.sin(t * 6.28) * (2.95 + o), 0, Math.cos(t * 6.28) * (2.95 + o)], KEEP);
  else if (kind === 'abbey_tomb') { if (v !== 1) h.lay('founder', { to: [0.95, 2.1, 0.5], c: '#a5a292', by: (x, y, z) => { const Y = y / 2.1 + 0.5; return [x, 1.06 + z * (Y < 0.55 ? 0.5 + 0.9 * Y : 1), 0.05 - y]; } }), h.lay('block', { to: [0.78, 0.44, 0.17], p: [0, 1.10, 1.17], r: [0.04, 0, 0], c: '#a5a292' }), h.lay('block', { to: [0.62, 0.15, 0.34], p: [0, 1.0, -0.92], c: '#a5a292' }); }
  else if (/^crypt/.test(kind)) for (const s of [-1, 1]) h.lay('frieze', { to: [2.62, 0.32, 0.20], p: [s * 1.31, 3.14, 3.42], r: [0, 0, s * 0.006], c: '#6d6b64', k: 1.1 });
}
/** Not made by anybody's hands: it grew, or it lay there. */
const WILD: ReadonlySet<string> = new Set([...GROWTH_KINDS, 'tree', 'pine', 'deadtree', 'boulder', 'obsidian', 'bush', 'oak', 'beech', 'fir', 'snag', 'birch', 'willow', 'webtree', 'cliff', 'bramble', 'hedge', 'high_hedge', 'topiary', 'fallen_oak', 'ivy', 'flower_bed', 'field', 'crop_row', 'grain', 'lavender', 'stook', 'bones', 'bone_pile', 'cocoon', 'web_wall', 'web_veil', 'web_gate', 'silk_shroud', 'silk_tree', 'thorn_wall', 'thorn_arch', 'leaf_drift', 'tall_fern', 'candle_cluster', 'campfire', 'ringed_trunk', 'named_tree', 'gold_tree', 'great_stump', 'moth_tree', 'root_plate', 'driftwood', 'cut_face', 'peat_bank', 'reed_stand']);
/** What says whose land it is brings its own shapes: tusks, cloth and great blocks, for which there are no parts. The art team's models take their place (frontline/kit.ts). */
const REIGN = /^reign_(small|large)$|^vhar_(banner|burnt_banner|hanging|torch|mask|shackles|streamers|cages|tusk|altar|spikes|drum|tusk_gate|great_tusk_gate|firetower|pyre|pyre_cold|temple|temple_cold)$/;
/** The shapes, once; from then on whoever makes models asks here first. */
export const shapes = async (): Promise<void> => { await load(); joiner.carved = (k, v, d) => carved(k as KitId, v, d); joiner.piece = carvedPiece; joiner.heap = (far, seed) => new Heap(far, seed); };
/** Shapes and page: for whoever has no helper. */
export const parts = async (): Promise<void> => { await shapes(); await wear(); };
/** The page as it can be handed over. */
export const pages = async (): Promise<[RawPage, RawPage]> => (await load()).pages();
export { goodsOf, type RawPage } from './glb.ts';
export { wear };
/** The ground has given way under one corner; the door still opens. */
const settle = (x: number, y: number, z: number): [number, number, number] => { const k = Math.min(1, Math.max(0, (y - 0.4) / 2.6)); return [x + 0.075 * k * (y - 0.4) * 0.5, y - 0.10 * k * (0.5 + x / 5.4) - 0.05 * k * (z > 0 ? 0 : -z / 3), z + 0.02 * k * y]; };
export function carved(kind: KitId, v: number, d: 0 | 1): THREE.BufferGeometry | null {
  if (WILD.has(kind) || REIGN.test(kind)) return null;
  const room = /_rooms?$|_in$|_work$/.test(kind), h = new Heap(d === 1, v * 131 + kind.length * 17 + 5), thing = THINGS[kind], root = ROOT[kind]; if (root) h.lay('block', { to: [root, 0.95, root], p: [0, -0.52, 0], c: '#6f6a60' }); if (thing) { thing(h, v); return h.build(); }
  const told: Told[] = []; let share: number;
  making.on = true; carver.all = told; carver.told = (t, p = [0, 0, 0], yaw = 0) => { told.push(t); return [part(known({ p: [], f: [], g: [] }, { as: 'told', size: [1, 1, 1], told: told.length - 1, at: (x, y, z) => { const q = rotate([x, y, z], [0, yaw, 0]); return [q[0] + p[0], q[1] + p[1], q[2] + p[2]]; } }), { c: '#000000' })]; };
  try { const prop = KIT[kind].build(v, d); making.on = false; carver.told = null; if (kind === 'waystone') { waystone(h); share = 1; h.old(prop.slice(2, 4)); } else if (kind === 'well') { well(h); share = 1; h.old(prop.slice(1, 2).map((q) => part(xf(q.poly, { s: [0.93, 1, 0.93], p: [0, -0.36, 0] }), q.paint))); } else { const age = room ? 'kept' : ageOf(kind); h.moss = age === 'sunk' ? 1.9 : age === 'ruined' ? 1.25 : 1; if (/^crypt/.test(kind) && !room) h.over = settle; share = carve(h, prop, told, SIGNS.test(kind), age, STEPS[kind], { whole: WHOLE.test(kind) || kind in WONDER_KINDS, dressed: kind.startsWith('abbey_'), clay: /^(mud_house|wind_tower)/.test(kind), discs: !/wagon|cart|ferry/.test(kind), tent: /^(tent|war_tent)$/.test(kind), room }); if (!room) also(h, kind, v, d); } } finally { making.on = false; carver.told = null; }
  if (share < 0.02) return null;
  if (kind.startsWith('cottage') && !room && d === 0) woodpile(h, -3.32, -1.2);
  return h.build();
}
