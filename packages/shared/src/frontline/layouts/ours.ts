import { reserveSpots } from '../outposts/ours/reserve.ts';
import { FRONT_ON } from '../outposts/switch.ts';
import { folkAt } from '../tales/people.ts';
import { atan2 } from '../../exact.ts';
import { contRoadDistance } from '../../continent/index.ts';
import type { StructureKind } from '../../frontier/layout.ts';
import type { FrontPerson } from './types.ts';
import type { Good, PlotDef } from '../types.ts';
import type { Box } from '../../realm/boxes.ts';
import { by, desk, far, isTown, keepAt, ringOf, round, spot, type Desk, type Pt, type Ring, type View, type When } from './desk.ts';
import { SMITHY_GROUND, atSmithy, smithyAt } from '../gear/smithy.ts';
import { refuge } from './refuge.ts';
import { settled } from './settled.ts';

/** What the people of the crossing put up: on the first evening tents and whatever came through on the wagons, later a palisade and houses, at last stone. */
const TAU = Math.PI * 2;
const from = (g: number): When => (v) => v.ours && v.growth >= g;
/** Tents until there is stone; then somebody has a roof there. */
const tentTill = (g: number, then: StructureKind | null): When => (v) => v.ours && v.growth >= g && (v.growth < 3 || (then ?? false));
const FOLK = ['folk_farmer', 'folk_farmwife', 'folk_miner', 'folk_trapper', 'folk_huntress', 'folk_carter', 'folk_grocer', 'folk_fisher'] as const;

/** Somebody who is there as long as what he is busy with. */
function person(s: Desk, key: string, look: string, at: Pt, yaw: number, doing: FrontPerson['doing'], when: When, to?: Pt): void { s.people.push({ it: { key, look, x: at.x, z: at.z, yaw, doing, ...(to ? { to: { x: to.x, z: to.z } } : {}) }, when }); }
const folk = (s: Desk): string => FOLK[Math.floor(s.rng() * FOLK.length)]!;

/** A fire, and tents round it with their mouths to the warmth. */
function hearth(s: Desk, i: number, o: Pt, tents: number, g: number): void {
  const open = atan2(s.node.banner.x - o.x, s.node.banner.z - o.z), on = from(g); s.set('campfire', o, 0, on); s.things.push({ it: { key: `hearth.${i}`, kind: 'fire', of: 'us', ...spot(o) }, when: on });
  for (let k = 0; k < tents; k++) {
    const a = open + ((k + 1) / (tents + 1)) * TAU + s.dice(-0.12, 0.12), d = s.dice(5, 5.6); s.set(s.node.ring === 0 ? 'refuge_tent' : 'tent', round(o, a, d), a + Math.PI + s.dice(-0.2, 0.2), tentTill(g, k === Math.floor(tents / 2) ? 'cottage' : (['shed', 'cord_wood', 'veg_bed', 'pig_sty'] as const)[(i + k) % 4]!), s.dice(0.95, 1.08));
    // Between two tents lies what did not fit into either.
    if (k + 1 < tents) { const b = a + (TAU / (tents + 1)) * 0.5; s.set((['crates', 'barrels', 'sack_heap', 'hand_cart', 'chop_block'] as const)[Math.floor(s.rng() * 5)]!, round(o, b, 5.4), s.rng() * 6, tentTill(g, null), 0.92); }
  }
  for (const k of [-1, 1]) s.set('bench', round(o, open + k * 1.25, 2.3), open + k * 1.25 + Math.PI, on);
  /* At the portal there is enough to do. */ const n = s.node.ring === 0 ? 2 - (i % 2) : 2; for (let k = 0; k < n; k++) { const a = open + 2.2 + k * 0.95 + s.dice(-0.15, 0.15); person(s, `hearth.${i}.${k}`, k === 2 || (s.node.ring === 0 && i % 4 === 0 && k === 1) ? 'folk_child' : folk(s), round(o, a, 1.9), a + Math.PI, k ? 'sit' : 'warm', on); }
  s.clears.push({ it: { ...o, r: 8 }, when: on }); s.yards.push({ it: { ...o, r: 6.5, grade: 0.36 }, when: on });
}

type Scene = readonly [r: number, lay: (s: Desk, o: Pt & { yaw: number }, on: When) => void];
/** `o.yaw`: to the middle of the place, where people come from. */
const STORES: Scene = [5.4, (s, o, on) => {
  s.set('free_shelter', by(o, -0.8, -2.2), o.yaw, on, 1.1); s.set('crates', by(o, 2.9, -2.4), o.yaw + 0.2, on, 1.1); s.set('crates', by(o, 3.2, -0.2), o.yaw + 1.4, on); s.set('barrels', by(o, -3.6, -0.4), 1, on); s.set('barrels', by(o, -3.4, 1.6), 2.4, from(2)); s.set('sack_heap', by(o, 1.4, 0.7), 0.4, on); s.set('sack_heap', by(o, 3.2, 1.9), 2, from(2)); s.set('chest_stack', by(o, 0.6, -4.3), o.yaw + 0.05, from(2), 0.8);
  s.things.push({ it: { key: 'stores', kind: 'stores', of: 'us', ...spot(by(o, 0, 1.6), o.yaw) }, when: on }); person(s, 'stores.0', 'folk_grocer', by(o, -0.4, 0.3), o.yaw, 'talk', on);
}];
const KITCHEN: Scene = [5, (s, o, on) => {
  s.set('watch_kettle', by(o, 0, -1), o.yaw, on); s.set('long_table', by(o, 0.2, 2.5), o.yaw, from(2)); s.set('log_pile', by(o, -3.3, -2.6), o.yaw + 0.5, on, 0.85); s.set('chop_block', by(o, -3.4, -0.6), 0, on); s.set('barrels', by(o, 3.1, -2.2), 0.7, on, 0.9);
  person(s, 'kitchen.0', 'folk_innkeeper', by(o, 1.5, -0.4), o.yaw - 1.9, 'warm', on); person(s, 'kitchen.1', 'folk_farmer', by(o, -2.4, -0.3), o.yaw - 1.8, 'chop', on);
}];
/** Those who came through last. */
const WOUNDED: Scene = [5.6, (s, o, on) => {
  s.set('free_shelter', by(o, -2.7, -1.8), o.yaw + 0.12, on, 1.05); s.set('free_shelter', by(o, 2.5, -2), o.yaw - 0.1, on, 1.05); s.set('wash_line', by(o, 0, -4.7), o.yaw + 0.05, on); s.set('barrels', by(o, 4.9, 1), 0, on, 0.8); s.set('bench', by(o, 0, 0.9), o.yaw, on);
  person(s, 'wounded.0', 'folk_corporal', by(o, -2.9, -0.9), o.yaw, 'sit', on); person(s, 'wounded.1', 'folk_knight', by(o, 2.2, -1.1), o.yaw, 'sit', on); person(s, 'wounded.2', 'folk_warden', by(o, 3.5, -0.8), o.yaw + 0.4, 'sit', on); person(s, 'wounded.3', 'folk_priestess', by(o, 1.4, 0.2), o.yaw + 2.6, 'talk', on);
}];
/** A rope between two posts, and whoever pulled the wagons through. */
const LINE: Scene = [5.8, (s, o, on) => {
  s.set('horse_line', by(o, -2.7, -0.8), o.yaw, on); s.set('horse_line', by(o, 2.6, -0.9), o.yaw, on); s.set('trough', by(o, 0, 1.7), o.yaw, on, 0.9); s.set('haystack', by(o, -4.2, -3.9), 0.4, on, 0.9); s.set('haystack', by(o, 3.6, -4.2), 2, from(2), 0.8);
  ['mount_horse_brown', 'front_ox', 'mount_horse_grey', 'front_ox_dark'].forEach((look, i) => person(s, `line.${i}`, look, by(o, -4 + i * 2.6 + s.dice(-0.2, 0.2), -2.4), o.yaw + s.dice(-0.12, 0.12), i % 2 ? 'graze' : 'stand', on)); person(s, 'line.groom', 'folk_carter', by(o, 1.9, 0.5), o.yaw + 2.8, 'talk', on);
}];
const WASHING: Scene = [4, (s, o, on) => { s.set('wash_line', by(o, 0, -1.6), o.yaw, on); s.set('wash_line', by(o, 0.3, 0.4), o.yaw + 0.1, on); s.set('trough', by(o, -0.6, 2.5), o.yaw, on, 0.8); person(s, 'washing.0', 'folk_farmwife', by(o, 0.8, 1.6), o.yaw + 3, 'talk', on); }];
const SAWYERS: Scene = [5.2, (s, o, on) => {
  s.set('log_pile', by(o, -2.6, -2.6), o.yaw + 0.1, on); s.set('log_pile', by(o, 0.9, -3.4), o.yaw - 0.1, on); s.set('cord_wood', by(o, 2.7, -0.4), o.yaw + 1.5, on); s.set('chop_block', by(o, -1.8, 0.5), 0, on); s.set('tool_rack', by(o, -4.2, 0.4), o.yaw + 1.5, from(2));
  person(s, 'saw.0', 'folk_miner', by(o, -0.7, 0.6), o.yaw - 1.6, 'chop', on); person(s, 'saw.1', 'folk_farmer', by(o, 1.1, -1.7), o.yaw + 1.6, 'hammer', on);
}];
/** What came through and has not been unpacked. */
const ARRIVED: Scene = [6, (s, o, on) => {
  const key = `arrived.${Math.round(o.x)}`; s.set('front_wagon', by(o, -2.8, -0.6), o.yaw + 0.25, on); s.set('cart', by(o, 1.4, -1.4), o.yaw - 0.3, on); s.set('hand_cart', by(o, 3.8, 0.9), o.yaw + 0.9, on); s.set('crates', by(o, 0.4, 2.4), 0.8, on); s.set('sack_heap', by(o, 4.1, -2.2), 0, on);
  person(s, `${key}.0`, 'folk_farmwife', by(o, -0.6, 1.6), o.yaw + 0.4, 'talk', on); person(s, `${key}.1`, 'folk_child', by(o, 0.6, 3.8), o.yaw + 2.9, 'play', on);
}];
const GRAVES: Scene = [4, (s, o, on) => { [-2.2, -0.6, 1, 2.6].forEach((r, i) => s.set('gravestone', by(o, r, -1.4 + (i % 2) * 0.3), o.yaw + s.dice(-0.1, 0.1), on)); person(s, 'graves.0', 'folk_monk', by(o, 0.2, 0.9), o.yaw + Math.PI, 'stand', on); }];
const STALLS: Scene = [5, (s, o, on) => { s.set('market', by(o, -2.3, -1), o.yaw + 0.1, on); s.set('market', by(o, 2.3, -1.2), o.yaw - 0.1, on); s.set('produce', by(o, 0, 1.9), o.yaw, on); person(s, 'stalls.0', 'folk_peddler', by(o, -2.2, -2.6), o.yaw, 'talk', on); person(s, 'stalls.1', 'folk_farmwife', by(o, 2.2, 0.8), o.yaw + 3, 'talk', on); }];
const GARDEN: Scene = [5, (s, o, on) => { for (const [r, a] of [[-2.1, -2.4], [2.1, -2.4], [-2.1, 0], [2.1, 0]] as const) s.set('veg_bed', by(o, r, a), o.yaw, on); s.set('bean_row', by(o, 0, 2.4), o.yaw, on); s.set('scarecrow', by(o, 0, -1.2), o.yaw, on); person(s, 'garden.0', 'folk_farmwife', by(o, 0.1, 0.9), o.yaw + 1.5, 'dig', on); }];
const line = (kinds: readonly (readonly [StructureKind, number, number, number])[]): Scene => [4.6, (s, o, on) => { for (const [k, r, a, y] of kinds) s.set(k, by(o, r, a), o.yaw + y, on); person(s, 'works.0', 'folk_miner', by(o, 0.4, 1.9), o.yaw + 3, 'hammer', on); }];
/** The good of the place: what one fetches here. */
export const WORKS: Readonly<Record<Good, Scene>> = {
  timber: line([['log_pile', -2.4, -1.6, 0.1], ['log_pile', 1.1, -2, -0.1], ['cord_wood', 3.2, 0.6, 1.5], ['chop_block', -2.6, 1.4, 0]]), iron: line([['ore_cart', -2.6, 0.4, 0.5], ['coal_sacks', 2.4, -1.6, 0], ['cut_stones', -1, -2.4, 0.3], ['ore_cart', 2.6, 1, -0.4]]),
  hides: line([['pelt_rack', -2.2, -1.8, 0.1], ['pelt_rack', 1, -2, -0.1], ['pelt_rack', 3, 0.4, 1.2], ['barrels', -3, 1, 0]]), stone: line([['cut_stones', -2.2, -1.4, 0.2], ['cut_stones', 1.4, -2, 1], ['stone_sled', 3.4, 1, 0.9], ['rubble', -2.8, 1.4, 0]]),
  herbs: line([['herb_patch', -2.2, -1.8, 0], ['herb_patch', 1, -1.8, 0], ['basket_heap', 3, 0.6, 0], ['tool_rack', -3.2, 0.8, 1.4]]), grain: line([['haystack', -2.4, -1.6, 0], ['haystack', 0.9, -2, 1], ['sack_heap', 2.9, 0, 0], ['hand_cart', -2.4, 1.6, 0.8]]),
  salt: line([['sack_heap', -2, -1.6, 0], ['sack_heap', 0.2, -2, 1], ['barrels', 2.6, -0.8, 0], ['hand_cart', -2.6, 1.2, 0.4]]), horn: line([['bone_pile', -2, -1.6, 0], ['pelt_rack', 1.2, -2, 0], ['barrels', 3, 0.4, 0], ['bone_pile', 2.6, 1.6, 1]]),
};

// ── Fixed ground ────────────────────────────────────────────────────────────────
/** What a plot has become when it is finished, and what stands about it then. Metres from its middle. */
const PLOTS: Readonly<Record<PlotDef['kind'], { house: StructureKind; stone?: StructureKind; s?: number; round: readonly (readonly [StructureKind, number, number, number])[] }>> = {
  palisade: { house: 'watchtower', round: [['log_pile', -3.4, 0.4, 1.5], ['weapon_rack', 3, 1.4, 0]] }, barracks: { house: 'longhouse', round: [['weapon_rack', 3.6, 3.9, 0], ['training_dummy', -4.8, 4.3, 0]] },
  workshop: { house: 'smithy', round: [['grind_stone', -3.9, 3.3, 0.4], ['coal_sacks', 4.6, 0.4, 0], ['log_pile', -4.8, -0.6, 1.5]] }, shrine: { house: 'waystone', s: 1.1, round: [['bench', -2.6, 1.4, 1], ['bench', 2.6, 1.4, -1]] }, board: { house: 'war_table', round: [['notice_board', -2.8, 0.6, 0.35], ['barrels', 2.9, -1.4, 0]] },
};
function plot(s: Desk, p: PlotDef): void {
  const def = PLOTS[p.kind], at = (n: 0 | 1 | 2 | 3) => (v: View): boolean => v.ours && v.growth >= 1 && v.plots[p.kind] === n, any: When = (v) => v.ours && v.growth >= 1, w = Math.min(p.w, 9) / 2 - 0.4, d = Math.min(p.d, 8) / 2 - 0.4;
  for (const a of [-1, 1]) for (const b of [-1, 1]) s.set('chop_block', by(p, a * w, b * d), 0, (v) => at(0)(v) || at(1)(v), 0.5);
  s.set('log_pile', by(p, -1.6, -0.6), p.yaw + 0.1, at(1)); s.set('crates', by(p, 1.6, -0.4), p.yaw, at(1)); s.set('sack_heap', by(p, 0.4, 1.4), 0, at(1));
  const large = p.kind === 'barracks' || p.kind === 'workshop'; s.set(large ? 'worksite' : 'scaffold', by(p, 0, 0), p.yaw, at(2), large ? 1 : 0.8); s.set('log_pile', by(p, large ? -4.6 : -2.9, 0.6), p.yaw + 1.5, at(2), 0.9);
  s.set(def.house, by(p, 0, 0), p.yaw, at(3), def.s ?? 1); for (const [k, r, a, y] of def.round) s.set(k, by(p, r, a), p.yaw + y, at(3));
  const front = p.kind === 'barracks' ? 4.6 : p.kind === 'workshop' ? 4.1 : 2.6; s.things.push({ it: { key: `plot.${p.kind}`, kind: ({ palisade: 'tower', barracks: 'barracks', workshop: 'forge', shrine: 'shrine', board: 'board' } as const)[p.kind], of: 'us', plot: p.kind, ...spot(by(p, 0, front), p.yaw) }, when: any });
  person(s, `plot.${p.kind}.0`, 'folk_miner', by(p, 1.2, front - 0.6), p.yaw + Math.PI, 'hammer', (v) => at(1)(v) || at(2)(v)); person(s, `plot.${p.kind}.1`, folk(s), by(p, -1.6, front - 0.2), p.yaw + Math.PI + 0.5, 'hammer', at(2));
  if (p.kind === 'workshop') person(s, 'smith', 'folk_smith', by(p, -0.4, 3.6), p.yaw, 'hammer', at(3)); if (p.kind === 'board') person(s, 'steward', 'folk_reeve', by(p, -2.6, 1.8), p.yaw, 'talk', at(3)); if (p.kind === 'barracks') person(s, 'sergeant', 'folk_sergeant', by(p, 1.4, 4.8), p.yaw, 'talk', at(3)); if (p.kind === 'shrine') person(s, 'priestess', 'folk_priestess', by(p, 1.6, 1.9), p.yaw, 'talk', at(3));
  s.clears.push({ it: { x: p.x, z: p.z, r: Math.max(p.w, p.d) / 2 + 2.5 }, when: any }); s.yards.push({ it: { x: p.x, z: p.z, r: Math.min(p.w, p.d) / 2 + 1.5, grade: 0.36 }, when: any });
}

/** Three wagons side by side, their shafts to where the yard looks; the heaps behind them go down as they fill. */
function yard(s: Desk): void {
  const y = s.node.yard, any = from(1), load = (v: View): number | null => (v.ours && v.growth >= 1 ? v.load : null);
  for (const [i, r] of [-7.4, 0, 7.4].entries()) {
    const share = (v: View): number => { const l = load(v); return l === null ? -1 : Math.max(0, Math.min(1, (l / 4) * 3 - i)); };
    for (const look of [0, 1, 2]) { const q = s.set('front_wagon', by(y, r, -1.6), y.yaw, (v) => (share(v) < 0 ? false : share(v) === 0 ? look === 0 : share(v) < 1 ? look === 1 : look === 2)); q.seed = q.seed - (q.seed % 3) + look; }
    for (const k of [-1, 1]) person(s, `ox.${i}.${k}`, k < 0 ? 'front_ox' : 'front_ox_dark', by(y, r + k * 0.75, 3.4), y.yaw, 'graze', (v) => share(v) === 1);
    const heap = by(y, r + 3.3, -6), at = by(y, r + 1, -4.6); s.set(i === 1 ? 'log_pile' : 'crates', heap, y.yaw + 0.2 * i, (v) => { const l = load(v); return v.ours && v.growth >= 1 && (l === null || share(v) < 1); }); s.set(i === 1 ? 'barrels' : 'sack_heap', by(y, r - 3.1, -6.2), i, (v) => share(v) >= 0 && share(v) < 0.5);
    person(s, `loader.${i}`, i === 1 ? 'folk_miner' : 'folk_carter', by(y, r + 2.6, -4.9), y.yaw, 'carry', (v) => share(v) >= 0 && share(v) < 1, at);
    s.things.push({ it: { key: `wagon.${i}`, kind: 'wagon', of: 'us', ...spot(by(y, r + 1.9, -1.6), y.yaw + 1.57) }, when: (v) => share(v) >= 0 });
  }
  // Whoever has nothing to load has time to mend.
  s.set('front_wagon', by(y, 7.6, -3), y.yaw + 0.5, (v) => v.ours && v.growth >= 1 && v.load === null); s.set('hand_cart', by(y, -10.9, -5.4), y.yaw + 1.1, any); person(s, 'yardmaster', 'folk_carter', by(y, -10.4, 0.6), y.yaw + 0.6, 'talk', any);
  s.clears.push({ it: { x: y.x, z: y.z, r: 14 }, when: any }); for (const r of [-7, 0, 7]) s.yards.push({ it: { ...by(y, r, 0), r: 8, grade: 0.4 }, when: any });
}

/** `stands`: houses of theirs we have moved into; ours goes round them. */
export function* ours(node: Desk['node'], ring: Ring, stands: readonly Box[] = []): Generator<void, Desk> {
  const s = desk(node, 'ours'), first = node.ring === 0, b = node.banner, to = (o: Pt): Pt & { yaw: number } => ({ ...o, yaw: atan2(b.x - o.x, b.z - o.z) });
  s.keep(b.x, b.z, 7.5); s.keep(node.yard.x, node.yard.z, 12, 8.5, node.yard.yaw); for (const p of node.plots) s.keep(p.x, p.z, Math.max(p.w / 2, 4), Math.max(p.d / 2, 4), p.yaw); if (node.landmark.kind === 'portal') { s.keep(node.landmark.x, node.landmark.z, 12); const m = { x: (node.landmark.x + b.x) / 2, z: (node.landmark.z + b.z) / 2 }; s.keep(m.x, m.z, 3.2, far(node.landmark, b) / 2, atan2(b.x - node.landmark.x, b.z - node.landmark.z)); }
  for (const g of ring.gates) s.keep(g.x, g.z, 5, 6, g.yaw); s.boxes.push(...stands, ...ring.pieces.map((q): Box => ({ x: q.x, z: q.z, hx: 2.6 * q.s, hz: 0.8, yaw: q.yaw }))); if (isTown(node)) { const k = keepAt(node); s.keep(k.x, k.z, 9, 9, k.yaw); }
  for (const p of folkAt(node.id)) s.keep(p.x, p.z, 1); const smithy = smithyAt(node); if (smithy) { const at = atSmithy(smithy, 0, SMITHY_GROUND.ahead); s.keep(at.x, at.z, SMITHY_GROUND.hx, SMITHY_GROUND.hz, at.yaw); } if (first && FRONT_ON) for (const q of reserveSpots()) s.keep(q.x, q.z, 11);
  if (node.landmark.kind === 'portal') { const p = node.landmark, on: When = () => true; s.part('portal'); s.set('front_portal', p, p.yaw, on); s.things.push({ it: { key: 'portal', kind: 'portal', of: 'us', ...spot(by(p, 0, 5), p.yaw) }, when: on }); s.clears.push({ it: { x: p.x, z: p.z, r: 21 }, when: on }); s.yards.push({ it: { ...by(p, 0, 3), r: 11, grade: 0.4 }, when: on }); }
  s.part('banner'); s.set('banner', b, b.yaw, (v) => v.flag === 'us', 1.35).seed = 2; s.things.push({ it: { key: 'banner', kind: 'banner', of: 'us', ...b }, when: (v) => v.flag === 'us' }); s.yards.push({ it: { x: b.x, z: b.z, r: first ? 9 : 5, grade: 0.38 }, when: () => true }); s.clears.push({ it: { x: b.x, z: b.z, r: 11 }, when: () => true });
  // Thrown up in the first hour, on the sides from which they will come: carts on their side, stakes.
  /* Nobody of theirs comes from where the portal is. */ const roads = ring.gates.filter((g) => node.landmark.kind !== 'portal' || contRoadDistance(g.x, g.z) < 2); s.part('hurry'); for (const [i, g] of roads.entries()) for (const k of [-1, 1]) { s.put('barricade', by(g, k * 5.4, -9), g.yaw + k * 0.3, (v) => v.flag === 'us' && !v.peace && v.wall < 3); s.put('host_stakes', by(g, k * (5.1 + i % 2), 7.5), g.yaw + k * 0.25, (v) => v.flag === 'us' && !v.peace && v.growth < 3); s.put('host_stakes', by(g, k * 9.6, 5), g.yaw + k * 0.45, (v) => v.ours && !v.peace); }
  s.part('yard'); yard(s); for (const p of node.plots) { s.part(`plot:${p.kind}`); plot(s, p); }
  s.part('wall');
  for (const q of ring.pieces) s.set('palisade', q, q.yaw, (v) => v.ours && v.growth >= 1 && q.rank < v.wall / 8 && (v.growth < 3 || 'stone_wall'), q.s);
  for (const [i, g] of ring.gates.entries()) { const on: When = (v) => v.ours && v.wall > 0 && (v.growth < 3 || 'stone_gate'); s.set('palisade_gate', g, g.yaw, on); s.things.push({ it: { key: `gate.${i}`, kind: 'gate', of: 'us', ...spot(g, g.yaw) }, when: on }); }
  const stood: Pt[] = []; for (const q of ring.line) { if (stood.some((o) => far(o, q) < 30) || ring.gates.some((g) => far(g, q) < 7)) continue; const d = far(ring.mid, q), t = { x: q.x + ((ring.mid.x - q.x) / d) * 3, z: q.z + ((ring.mid.z - q.z) / d) * 3 }; if (s.put('watchtower', t, atan2(q.x - ring.mid.x, q.z - ring.mid.z), (v) => v.ours && v.growth >= 1 && v.wall >= 6 && (v.growth < 3 || 'round_tower'))) stood.push(q); }
  yield;
  // Of the camp at the portal what an army needs stands in the middle, and round that, still behind the wall, is room for those who have fled (refuge.ts).
  const core = first ? ringOf(node, 2.5, 3.7, true).line : ring.line;
  // Fires first, so that everybody has a place to sleep; then what an army of the homeless needs.
  const scene = (name: string, [r, lay]: Scene, on: When, o: { near?: Pt; out?: boolean } = {}): boolean => { s.part(name); const at = s.room(o.near ?? ring.mid, r, o.out ? { from: 6, within: node.r + 26, out: ring.line } : { in: core, within: node.r * 1.1 }) ?? s.room(o.near ?? ring.mid, r, { from: 6, within: node.r + 34 }); if (!at) return false; lay(s, to(at), on); s.clears.push({ it: { ...at, r: r + 1 }, when: on }); s.yards.push({ it: { ...at, r: r * 0.85, grade: 0.35 }, when: on }); return true; };
  const fires = first ? [1, 1, 1, 1, 1, 1, 2, 2] : [1, 2, 2]; for (const [i, g] of fires.entries()) { s.part(`hearth:${i}`); const at = (/* At the portal the ground behind the wall is for those who have fled (refuge.ts). */ first ? null : s.room(ring.mid, 7.4, { in: ring.line, within: node.r * 1.1 })) ?? s.room(ring.mid, 7.4, { from: 8, within: node.r + (first ? 46 : 34), ...(first ? { out: ring.line } : {}) }); if (at) hearth(s, i, at, first ? (i % 2 ? 5 : 6) : 4, g);  yield; }
  scene('stores', STORES, from(1), { near: node.yard }); yield; scene('kitchen', KITCHEN, from(1)); yield; if (first) for (const k of [0, 1, 2]) scene(`arrived.${k}`, ARRIVED, (v) => v.ours && v.growth === 1, k ? { near: node.landmark } : {}); yield; scene('wounded', WOUNDED, first ? from(1) : (v) => v.ours && v.growth >= 1 && !v.peace); yield; scene('line', LINE, from(first ? 1 : 2), { near: node.yard }); yield; scene('saw', SAWYERS, (v) => v.ours && v.growth >= 1 && v.growth < 3); yield; scene('works', WORKS[node.good], from(first ? 2 : 1), { out: true }); yield; scene('washing', WASHING, from(first ? 1 : 2)); if (first) scene('graves', GRAVES, from(1), { out: true }); yield; scene('stalls', STALLS, (v) => v.ours && v.peace && v.growth >= 2); yield; scene('garden', GARDEN, (v) => v.ours && v.peace && v.growth >= 1, { out: true });
  yield;
  s.part('posts');
  const post = (key: string, at: Pt, yaw: number, where: 'gate' | 'banner' | 'tower' | 'fire' | 'yard' | 'round', route?: readonly Pt[]): void => { s.posts.push({ it: { key, at: where, x: at.x, z: at.z, yaw, ...(route ? { route: route.map((p) => ({ x: p.x, z: p.z })) } : {}) }, when: (v) => v.flag === 'us' }); };
  post('banner.0', by(b, 1.8, 1.2), b.yaw, 'banner'); ring.gates.forEach((g, i) => post(`gate.${i}.0`, by(g, 1.9, -2.6), g.yaw, 'gate')); post('banner.1', by(b, -1.8, 1.2), b.yaw, 'banner'); ring.gates.forEach((g, i) => post(`gate.${i}.1`, by(g, -1.9, -2.6), g.yaw, 'gate')); post('yard.0', by(node.yard, 10.4, 5), node.yard.yaw, 'yard'); if (ring.gates.length > 1) ring.gates.forEach((g, i) => { const n = ring.gates[(i + 1) % ring.gates.length]!; post(`round.${i}`, by(g, 0, -6), g.yaw, 'round', [by(g, 0, -6), by(b, 4, 4), by(n, 0, -6)]); }); for (const [i, k] of [0, 1, 2, 3].entries()) post(`banner.${i + 2}`, round(b, k * 1.57 + 0.78, 5), k * 1.57 + 0.78, 'banner');
  yield; settled(s, ring, first); if (first) { yield; refuge(s, ring); }
  return s;
}
