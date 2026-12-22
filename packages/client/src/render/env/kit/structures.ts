import { FOOTPRINTS, mulberry32, type ScatterKind, type Structure, type StructureKind, type ValeStructureKind } from '@frontier/shared';
import { PAL } from '../../materials/palette.ts';
import { join, loft, rock, shard, tube, xf, type V3 } from '../../materials/geo/index.ts';
import type { Detail } from './carpentry.ts';
import { campfire, campTent, chapel, cottage, field, guildhall, longhouse, market, smithy, statue, storehouse, townhouse, waystone, well, windmill } from './settlement.ts';
import { grandSpire, keep, palisade, palisadeGate, roundTower, stoneGate, stoneWall, townBanner, watchtower } from './fortress.ts';
import { ashTower, boneTotem, cage, cinderCitadel, darkKeep, emberBrazier, lavaForge, obsidianGate, obsidianTower, obsidianWall, spikeGate, spikeWall, warBannerPole, warTent } from './horde.ts';
import { gild, metroGate, metroHouse, metroTower, metroWall } from './metropolis.ts';
import { ruinHouse, ruinWall, rubble } from './ruins.ts';
import { boulder, deadTree, pine, shards, tree } from './index.ts';
import { part, type Prop } from './prop.ts';
import type { Harm } from './wreck.ts';

/** Column of smoke or steam a structure gives off: local position, puff size, how dark. */
export interface Plume { at: V3; size: number; soot: number; /** Column height factor; siege fires are seen across the map. */ tall?: number }

export interface KitEntry {
  /** How many looks the seed picks from. */
  variants: number;
  build(variant: number, detail: Detail): Prop;
  plume?: (variant: number) => Plume | null;
}

/** Things only the client distinguishes: a watchtower held by the enemy is not the same tower. */
export type KitId = StructureKind | 'ash_tower' | ScatterKind | 'metro_wall' | 'metro_gate' | 'metro_tower' | 'metro_house' | 'metro_keep' | 'metro_guildhall' | 'metro_chapel';
/** What a Metropolis builds where a City would build something plainer. Same footprints. */
const METRO: Readonly<Partial<Record<StructureKind, KitId>>> = { stone_wall: 'metro_wall', stone_gate: 'metro_gate', round_tower: 'metro_tower', townhouse: 'metro_house', keep: 'metro_keep', guildhall: 'metro_guildhall', chapel: 'metro_chapel' };

const one = (build: (v: number, d: Detail) => Prop, plume?: Plume): KitEntry => ({ variants: 1, build, ...(plume ? { plume: () => plume } : {}) });
const many = (variants: number, build: (v: number, d: Detail) => Prop, plume?: KitEntry['plume']): KitEntry => ({ variants, build, ...(plume ? { plume } : {}) });
const smoke = (x: number, y: number, z: number, size = 0.62, soot = 0.12): Plume => ({ at: [x, y, z], size, soot });

const VALE_KINDS: readonly ValeStructureKind[] = ['fountain', 'inn', 'store', 'armory', 'mage_tower', 'training_dummy', 'archery_butt', 'weapon_rack', 'notice_board', 'lamp_post', 'signpost', 'cart', 'barrels', 'crates', 'flower_bed', 'hedge', 'barn', 'haystack', 'fence', 'scarecrow', 'lodge', 'pelt_rack', 'log_pile', 'dock', 'rowboat', 'fish_rack', 'mine_entrance', 'cliff', 'scaffold', 'ore_cart', 'candle_cluster', 'burrow_hut', 'web_wall', 'cocoon', 'bone_pile', 'bandit_tent', 'barricade', 'broken_tower', 'loot_pile', 'crypt', 'gravestone', 'iron_fence', 'angel_statue', 'castle_wall', 'castle_tower', 'castle_gate', 'throne_ruin', 'thorn_wall'];
/** Stand-ins of about the right size, until each has a model of its own. */
const box = (kind: ValeStructureKind): KitEntry => { const f = FOOTPRINTS[kind]; return one(() => (f.k === 'none' ? [] : [part(xf(rock(mulberry32(4), 1, { detail: 0 }), { s: f.k === 'circle' ? [f.r, f.h / 2, f.r] : [f.hx, f.h / 2, f.hz], p: [0, f.h / 2, 0] }), { c: PAL.stoneShade, v: 0.1, top: 0.2 })])); };
const VALE_KIT = Object.fromEntries(VALE_KINDS.map((k) => [k, box(k)])) as unknown as Record<ValeStructureKind, KitEntry>;

export const KIT: Readonly<Record<KitId, KitEntry>> = {
  ...VALE_KIT,
  waystone: one(waystone), campfire: one(campfire, smoke(0, 1.5, 0, 0.13, 0.2)), tent: many(3, campTent),
  cottage: many(3, cottage, (v) => smoke(v === 1 ? -2.1 : 2.1, 5.6, -0.9)), longhouse: many(2, longhouse, () => smoke(2.2, 7.3, 0, 0.6)), storehouse: one(storehouse),
  well: one(well), field: many(2, field), windmill: one(windmill), smithy: one(smithy, smoke(1.7, 6.9, -0.9, 0.75, 0.75)), market: many(3, market), chapel: one(chapel),
  townhouse: many(3, townhouse, (v) => smoke(v === 1 ? -1.6 : 1.7, v === 2 ? 9.6 : 8.7, -1.4)), guildhall: many(2, guildhall, () => smoke(-3.6, 10.4, -1.6, 0.55)),
  palisade: many(3, palisade), palisade_gate: one(palisadeGate), stone_wall: many(3, stoneWall), stone_gate: one(stoneGate), watchtower: one(watchtower), round_tower: many(3, roundTower),
  keep: many(2, keep), grand_spire: one(grandSpire), statue: many(2, statue), banner: many(2, townBanner),
  metro_wall: many(3, metroWall), metro_gate: one(metroGate), metro_tower: many(3, metroTower), metro_house: many(3, metroHouse, (v) => smoke(v === 1 ? -1.6 : 1.7, [13.2, 14.4, 12.2][v]!, -1.4)),
  metro_keep: many(2, (v, d) => gild(keep(v, d))), metro_guildhall: many(2, (v, d) => gild(guildhall(v, d)), () => smoke(-3.6, 10.4, -1.6, 0.55)), metro_chapel: one((v, d) => gild(chapel(v, d))),
  ruin_wall: many(3, ruinWall), ruin_house: many(3, ruinHouse), rubble: many(3, rubble),
  war_tent: many(3, warTent), spike_wall: many(3, spikeWall), spike_gate: one(spikeGate), ember_brazier: one(emberBrazier, smoke(0, 2.9, 0, 0.17, 0.85)), war_banner: many(2, warBannerPole), bone_totem: many(3, boneTotem),
  obsidian_wall: many(3, obsidianWall), obsidian_gate: one(obsidianGate), obsidian_tower: many(2, obsidianTower), dark_keep: many(2, darkKeep, () => smoke(0, 24, 0, 1.6, 0.95)),
  // Variant 2 is reserved for the Heartland.
  cinder_citadel: many(3, cinderCitadel, (v) => smoke(0, v === 2 ? 66 : 47, 0, v === 2 ? 4 : 2.8, 1)), lava_forge: one(lavaForge, smoke(-1.7, 8.3, -0.9, 0.95, 0.95)), cage: many(2, cage),
  ash_tower: one(ashTower, smoke(0, 14.6, 0, 0.9, 0.95)),
  // Wild scatter, modelled at scale 1 with the collider sizes from worldScatter().
  tree: many(3, (v, d) => (d ? farTree(v) : tree(6.4, 40 + v * 7, v === 1 ? AUTUMN : undefined, 0.36))), pine: many(3, (v, d) => (d ? farPine(v) : pine(7.6, 60 + v * 5, v === 2 ? '#5d7446' : '#456043', v === 2 ? '#8b9a55' : '#6b8850'))),
  deadtree: many(2, (v, d) => (d ? farSnag(v) : deadTree(5, 80 + v * 3, 0.34, v === 0))), boulder: many(3, (v, d) => (d ? [part(xf(rock(mulberry32(v + 9), 1, { detail: 0 }), { s: [1.2, 1.25, 1.2], p: [0, 0.8, 0] }), { c: PAL.stoneShade, v: 0.1, top: 0.2 })] : boulder(1.2, 2.2, 90 + v * 11, 0))),
  oak: many(3, (v, d) => (d ? farTree(v) : tree(8, 140 + v * 7, undefined, 0.5))), birch: many(3, (v, d) => (d ? farTree(v) : tree(6.6, 170 + v * 7, AUTUMN, 0.2))), willow: many(3, (v, d) => (d ? farTree(v) : tree(6, 190 + v * 7, undefined, 0.4))), webtree: many(3, (v, d) => (d ? farPine(v) : pine(8.2, 210 + v * 5, '#2f3a40', '#46535a'))),
  obsidian: many(3, (v, d) => (d ? [part(shard(mulberry32(v + 5), 3.3, 0.6, 4, 0.12), { c: PAL.obsidian, v: 0.1, top: 0.3 })] : shards(3.2, 70 + v * 9, 5, v !== 1))),
};

const AUTUMN = ['#a8692c', '#cf8f36', '#e6b552'] as const;
function farTree(v: number): Prop {
  const c = v === 1 ? AUTUMN : [PAL.leafDark, PAL.leaf, PAL.grassLight];
  return [part(loft([{ y: -0.2, r: 0.5 }, { y: 3.6, r: 0.26 }], { n: 4, capTop: false }), { c: PAL.wood }), part(join(xf(rock(mulberry32(v + 1), 1.75, { detail: 0, cuts: 0, squash: [1, 0.8, 1] }), { p: [0, 5.0, 0] }), xf(rock(mulberry32(v + 2), 1.25, { detail: 0, cuts: 0, squash: [1, 0.75, 1] }), { p: [1.1, 4.1, 0.5] })), { c: (f) => (f.ny > 0.4 ? c[2]! : f.ny > -0.2 ? c[1]! : c[0]!), v: 0.07 })];
}
function farPine(v: number): Prop {
  return [part(loft([{ y: -0.6, r: 0.34 }, { y: 2, r: 0.24 }], { n: 4, capTop: false, capBot: false }), { c: PAL.woodDark }), part(join(loft([{ y: 1.1, r: 1.8 }, { y: 4.8, r: 0.1 }], { n: 5, phase: v }), loft([{ y: 3.6, r: 1.25 }, { y: 7.8, r: 0.02 }], { n: 5, phase: v + 0.6 })), { c: (f) => (f.nx < 0.1 && f.ny > 0 ? (v === 2 ? '#8b9a55' : '#6b8850') : '#456043'), v: 0.06 })];
}
function farSnag(v: number): Prop {
  return [part(join(tube([[0, -0.2, 0], [0.15, 2.4, 0.1], [-0.1 + v * 0.3, 4.3, 0]], [0.45, 0.26, 0.03], 4), tube([[0.1, 2.0, 0], [1.1, 3.2, 0.3], [1.3, 4.1, 0.3]], [0.18, 0.1, 0.01], 3), tube([[0.1, 2.6, 0], [-0.9, 3.4, -0.4], [-1.2, 4.4, -0.3]], [0.16, 0.09, 0.01], 3)), { c: PAL.coal, v: 0.12, top: 0.3 })];
}

/** Kinds a siege can visibly hurt. Waystone and storehouse always stand: respawn and quests depend on them. */
const HURT: ReadonlySet<StructureKind> = new Set(['cottage', 'longhouse', 'smithy', 'market', 'chapel', 'townhouse', 'guildhall', 'windmill', 'field', 'well', 'palisade', 'palisade_gate', 'stone_wall', 'stone_gate', 'watchtower', 'round_tower', 'keep', 'grand_spire', 'statue', 'banner']);
const SKYLINE: ReadonlySet<StructureKind> = new Set(['keep', 'grand_spire', 'palisade_gate', 'stone_gate']);
/** Share of buildings at levels 1, 2 and 3 for each stage of town damage. */
const SPREAD = [[0, 0, 0], [0.45, 0, 0], [0.42, 0.46, 0], [0.1, 0.36, 0.54]] as const;

/** How badly this one building is hit. Steady per slot, so a town decays building by building instead of reshuffling. */
export function harmOf(s: Structure, damage: 0 | 1 | 2 | 3): Harm {
  if (damage === 0 || !HURT.has(s.kind)) return 0;
  if (SKYLINE.has(s.kind)) return damage;
  const [a, b, c] = SPREAD[damage], r = ((s.seed >> 5) % 1000) / 1000;
  return r < c ? 3 : r < c + b ? 2 : r < c + b + a ? 1 : 0;
}

/** Which model stands for a structure. */
export function kitFor(s: Structure, ai: boolean, throne: boolean, tier: number): { id: KitId; variant: number } {
  const id: KitId = s.kind === 'watchtower' && ai ? 'ash_tower' : (!ai && tier >= 4 && METRO[s.kind]) || s.kind, e = KIT[id];
  if (id === 'cinder_citadel') return { id, variant: throne ? 2 : s.seed % 2 };
  return { id, variant: s.seed % e.variants };
}

/** Instance scale: exactly how structureColliders() applies `s`, so nothing is wider than what blocks you. */
export function structureScale(s: Structure, out: { x: number; y: number; z: number }): void {
  const f = FOOTPRINTS[s.kind];
  if (f.k === 'box') { out.x = s.s; out.y = 1; out.z = 1; } else if (f.k === 'gate') { out.x = out.y = out.z = 1; } else { out.x = out.y = out.z = s.s; }
}
