import type { CaveDef, CavePlan } from '../../caves/index.ts';
import type { Knot } from '../../caves/shape.ts';
import { cos, hypot, sin } from '../../exact.ts';
import { hashString, mulberry32 } from '../../rng.ts';
import type { EnemyDraft } from '../../realm/draft.ts';
import type { LandFamily } from '../gear/goods/types.ts';
import { FRONT_PLAN } from '../plan.ts';
import type { WildDef } from '../types.ts';
import type { Nature } from './types.ts';

/**
 * Caves over here (docs/CAVES.md says how one is made and drawn). Nobody has laid them by hand: wherever the land has a `cave` among its places of the
 * wild there is one, dug into the rock behind that spot by the rules below. What lives in it follows from the country, how many people it is for from
 * how far in it lies. So a land drawn anew has its caves as soon as the drawing says where. A leaf: asks nobody but the plan.
 */
export interface CaveKind {
  readonly name: string; /** One line that somebody says about it. */ readonly blurb: string;
  /** Small ones out of the country (kinds.ts), in heaps. */ readonly small: string;
  /** Lives only in here. */ readonly dweller: Omit<EnemyDraft, 'level' | 'carries'>;
  /** Sits at the end of it. */ readonly last: Omit<EnemyDraft, 'level' | 'carries' | 'rank'>;
  /** What it sits on. */ readonly hoard: LandFamily; /** Standing water in it. */ readonly wet?: true;
}
export const CAVE_KINDS: Readonly<Record<Nature, CaveKind>> = {
  strand: { name: 'The Under-Quay', blurb: 'Somebody has built a quay in there. It faces the wrong way.', small: 'slipper_crab', wet: true, hoard: 'metal', dweller: { name: 'Bilge Hand', kind: 'fighter', body: 'drowned', tint: ['#4f6a68', 0.4], abilities: ['e_heavy_blow'], hide: 'bare', school: 'frost' }, last: { name: 'Mother of Barnacles', title: 'All of This Is Her', kind: 'brute', body: 'crab_giant', scale: 2, tint: ['#5a6a6a', 0.4], abilities: ['e_sweep_round', 'e_drag_down', 'e_trample'], hide: 'mail' } },
  salt: { name: 'The Pan Room', blurb: 'They kept things in there that were supposed to last. They have.', small: 'salt_mite', hoard: 'hide', dweller: { name: 'Pan Hand', title: 'Will Keep', kind: 'fighter', body: 'embalmed', tint: ['#d8d0b8', 0.45], abilities: ['e_heavy_blow'], hide: 'bare' }, last: { name: 'The Foreman', title: 'Is Mostly Salt by Now', kind: 'brute', body: 'stone_golem', scale: 0.62, tint: ['#e6e2d2', 0.6], abilities: ['e_ground_slam', 'e_heavy_blow', 'e_rockfall'], hide: 'stone' } },
  grass: { name: 'The Sett', blurb: 'Whatever dug it had time, and shoulders.', small: 'chaff_tick', hoard: 'hide', dweller: { name: 'Sett Hound', kind: 'swift', body: 'hyena', scale: 1.05, tint: ['#6a4a30', 0.45], abilities: ['e_hamstring', 'e_rend'] }, last: { name: 'The Long Sleeper', title: 'Wakes for Nothing. You Are Not Nothing', kind: 'brute', body: 'bear', scale: 1.9, tint: ['#5a3f2c', 0.4], abilities: ['e_maul_swipe', 'e_ground_slam', 'e_rend'] } },
  fen: { name: 'The Peat Cellar', blurb: 'Everything one puts down there is still there. That is the trouble with it.', small: 'leechling', wet: true, hoard: 'timber', dweller: { name: 'Cellar Man', title: 'Was Put Here to Keep', kind: 'fighter', body: 'drowned', tint: ['#7a6a50', 0.55], abilities: ['e_heavy_blow', 'e_rend'], hide: 'bare' }, last: { name: 'The Cellarer', title: 'Has the Key Somewhere in There', kind: 'brute', body: 'ooze', scale: 1.7, tint: ['#4a3a28', 0.65], abilities: ['e_mudwave', 'e_rot_breath', 'e_sweep_round'], school: 'nature', hide: 'bare' } },
  fire: { name: 'The Ash Cupboard', blurb: 'Somebody has been putting the embers away in there for a very long time.', small: 'clinker', hoard: 'metal', dweller: { name: 'Cupboard Newt', kind: 'swift', body: 'salamander', scale: 0.9, abilities: ['e_fire_breath'], school: 'fire' }, last: { name: 'Grandfather Cinder', title: 'Do Not Blow on Him', kind: 'brute', body: 'magma_brute', scale: 1.1, tint: ['#2a2030', 0.35], abilities: ['e_ground_slam', 'e_fire_breath', 'e_cinderfall'], school: 'fire', hide: 'stone' } },
  wood: { name: 'Under the Roots', blurb: 'There is a door in the hill, and it has been swept.', small: 'thimble_spinner', hoard: 'fibre', dweller: { name: 'Root Spinner', kind: 'swift', body: 'spinner', scale: 1.05, tint: ['#4a5236', 0.45], abilities: ['e_venom_bite', 'e_web_shot'], school: 'nature' }, last: { name: 'Great-Aunt Eight', title: 'Do Sit Down', kind: 'brute', body: 'silkmother', scale: 1.05, tint: ['#6a6a52', 0.4], abilities: ['e_venom_spray', 'e_web_shot', 'e_pounce'], school: 'nature' } },
  falls: { name: 'Behind the Water', blurb: 'It is louder in there than outside, and there is less water. Work that out.', small: 'spatter', wet: true, hoard: 'metal', dweller: { name: 'Went Behind', title: 'Only for a Moment', kind: 'fighter', body: 'drowned', scale: 1.04, tint: ['#8aa0a8', 0.45], abilities: ['e_heavy_blow', 'e_cold_hands'], hide: 'bare', school: 'frost' }, last: { name: 'The One Behind It', title: 'Has Been Listening', kind: 'brute', body: 'water_elemental', scale: 1.3, tint: ['#2b5f9a', 0.3], abilities: ['e_geyser', 'e_drag_down', 'e_frost_ring'], school: 'frost' } },
  steps: { name: 'The Seed Vault', blurb: 'Next year is in there. So is somebody who has not been paid.', small: 'eel_thief', hoard: 'fibre', dweller: { name: 'Vault Adder', kind: 'swift', body: 'serpent_giant', scale: 0.55, tint: ['#7a7a3a', 0.6], abilities: ['e_venom_bite', 'e_leap_at'], school: 'nature' }, last: { name: 'The Long Tenant', title: 'Pays in Skins', kind: 'brute', body: 'serpent_giant', scale: 1.15, tint: ['#c8a468', 0.55], abilities: ['e_venom_spray', 'e_sweep_round', 'e_leap_at'], school: 'nature' } },
  high: { name: 'The Cold Pantry', blurb: 'Nothing goes off in there. Not even the guests.', small: 'icicle', hoard: 'hide', dweller: { name: 'Pantry Guest', title: 'Is Still at Table', kind: 'fighter', body: 'frost_dead', abilities: ['e_heavy_blow'], hide: 'bare', school: 'frost' }, last: { name: 'White Uncle', title: 'Came Up Here for the Quiet', kind: 'brute', body: 'giant_ape', scale: 1.35, tint: ['#e4e8ea', 0.6], abilities: ['e_rockfall', 'e_ground_slam', 'e_sweep_round'] } },
  drums: { name: 'The Hollow Drum', blurb: 'One hears them practise. Nobody has ever seen them go in.', small: 'flue_bats', hoard: 'hide', dweller: { name: 'Second Drummer', title: 'Is Waiting for the First', kind: 'swift', body: 'ghoul', tint: ['#8a3a30', 0.5], abilities: ['e_leap_at', 'e_rend'], hide: 'bare' }, last: { name: 'The First Drummer', title: 'Several of Them, to Be Exact', kind: 'brute', body: 'charnel_hulk', scale: 1.1, tint: ['#7a3a30', 0.3], abilities: ['e_ground_slam', 'e_sweep_round', 'e_thunderclap'] } },
  seat: { name: 'The Servants\' Stair', blurb: 'It goes down, and it is still being used.', small: 'candle_beetle', hoard: 'metal', dweller: { name: 'Kept On', title: 'After the House Was Gone', kind: 'fighter', body: 'revenant', scale: 0.98, tint: ['#7a7a5a', 0.4], abilities: ['e_bone_cleave'], hide: 'mail' }, last: { name: 'The Butler', title: 'You Are Not on the List', kind: 'fighter', body: 'revenant', scale: 1.5, tint: ['#3a3038', 0.5], abilities: ['e_sweeping_blade', 'e_kings_ring', 'e_bone_cleave'], hide: 'mail' } },
  field: { name: 'The Turnip Cellar', blurb: 'They stopped storing turnips in there. They will not say what stopped them.', small: 'chaff_tick', hoard: 'fibre', dweller: { name: 'Left Standing', kind: 'fighter', body: 'hedge_strawman', scale: 1.05, tint: ['#8a4a2c', 0.35], abilities: ['e_lunge', 'e_sweep_round'], hide: 'bare' }, last: { name: 'Nobody\'s Harvest', title: 'It Came In by Itself', kind: 'brute', body: 'osier', scale: 1.9, tint: ['#c8a040', 0.5], abilities: ['e_grave_grasp', 'e_ground_slam', 'e_thunderclap'], school: 'nature' } },
};

// ── Which there are, and how they run ───────────────────────────────────────────

/** A place in it where somebody or something is, `r` metres of room round it. */
export interface CaveRoom { readonly x: number; readonly z: number; readonly r: number }
export interface DelvePlan extends CavePlan { readonly rooms: { readonly way: readonly CaveRoom[]; readonly first: CaveRoom; readonly second: CaveRoom; readonly side: CaveRoom; readonly heart: CaveRoom }; /** Along its way, for lights: the last ones stand in the heart. */ readonly line: readonly (readonly [x: number, z: number])[]; /** Metres of rock over the thinnest place of its roof; under 0 it shows. */ readonly cover: number; /** How high the bank rises behind the opening. */ readonly bank: number; readonly pool: { x: number; z: number; r: number; under: number } | null }
export interface DelveDef extends CaveDef { readonly wild: WildDef; plan(land: (x: number, z: number) => number): DelvePlan }

/** Forward into the rock, to the side, under the mouth, half its width, its height. */
type Step = readonly [s: number, t: number, under: number, wide: number, high: number];
interface Way { readonly main: readonly Step[]; readonly side: readonly Step[]; readonly also?: readonly Step[]; readonly first: number; readonly second: number; readonly pillars: readonly (readonly [s: number, t: number, r: number])[] }
const PORCH: readonly Step[] = [[-8, 0, 0, 2.6, 5], [0, 0, 0, 2.3, 3.9], [9, 0.9, 1, 2.4, 4]];
/** Four ways a hill can be hollow. Round the bend before anybody can look further, and never the same width twice. */
const WAYS: readonly Way[] = [
  { main: [...PORCH, [18, 5, 2.6, 3, 4.6], [27, 13, 4.6, 2.6, 4.2], [36, 21, 6.2, 7, 5.6], [47, 14, 7.6, 2.7, 4], [55, 3, 9, 3.1, 4.6], [64, -8, 10.4, 8.4, 6.6], [73, -19, 11.6, 2.8, 4.4], [82, -28, 12.6, 11, 9]], side: [[36, 21, 6.2, 3, 4], [42, 33, 7, 2.2, 3.5], [51, 41, 7.4, 5, 4.4]], first: 5, second: 8, pillars: [[62, -5, 1.3], [84, -31, 1.7]] },
  { main: [...PORCH, [18, -4, 2.8, 2.8, 4.4], [28, -5, 4.8, 7.4, 6], [39, 4, 6.4, 2.6, 4.1], [50, 9, 7.6, 2.9, 4.4], [60, 5, 8.8, 8.6, 6.4], [70, -6, 10.4, 2.8, 4.2], [78, -17, 11.6, 3, 4.6], [80, -31, 12.8, 10.4, 8.6]], side: [[28, -5, 4.8, 3, 4], [29, -19, 5.4, 2.1, 3.4], [37, -28, 5.8, 4.8, 4.2]], also: [[28, -5, 4.8, 3, 4], [42, -10, 6.6, 2.4, 3.9], [52, -5, 7.8, 2.6, 4], [60, 5, 8.8, 4, 4.4]], first: 4, second: 7, pillars: [[30, -2, 1.2], [58, 8, 1.4], [77, -33, 1.5]] },
  { main: [...PORCH, [17, 4, 3, 2.9, 4.6], [25, 12, 5.4, 3, 4.6], [30, 23, 7.8, 7.2, 5.8], [27, 36, 9.8, 2.7, 4.2], [33, 47, 11.4, 3, 4.6], [45, 52, 12.8, 8.2, 6.4], [57, 45, 14.4, 2.8, 4.4], [65, 34, 15.8, 11.4, 9.6]], side: [[45, 52, 12.8, 3, 4], [50, 65, 13.4, 2.2, 3.5], [60, 71, 13.8, 5, 4.4]], first: 5, second: 8, pillars: [[43, 49, 1.3], [68, 32, 1.8], [62, 38, 1.1]] },
  { main: [...PORCH, [19, 3, 2.4, 3.2, 4.8], [31, -3, 4, 8.2, 6.4], [44, -10, 5.8, 2.6, 4], [54, -6, 7.2, 3, 4.4], [64, 4, 8.6, 7.6, 5.8], [76, 9, 10.2, 2.8, 4.2], [89, 5, 11.6, 11.8, 9.2]], side: [[64, 4, 8.6, 3, 4], [66, 18, 9.2, 2.2, 3.5], [75, 27, 9.6, 5, 4.2]], first: 4, second: 7, pillars: [[33, -6, 1.4], [66, 1, 1.1], [92, 9, 1.9], [86, 1, 1.2]] },
];
/** The opening is looked for from the spot into the rock, so far and so much to each side; there the ground has to go up by this within two metres. */
const SEEK = { deep: 48, wide: 32, turn: 0.8, bank: 3.2 } as const;
/** Where the ground before the line is looked at (metres before it, metres aside): a foot that has begun to climb there is a wall to whoever comes. */
const FOOT = [[1, 0], [2, 0], [2, 1.6], [2, -1.6], [3.5, 0], [3.5, 2], [3.5, -2], [5, 0], [7, 0]] as const;
type Land = (x: number, z: number) => number;
interface Opening { x: number; z: number; yaw: number; bank: number }
/** Where the bank is steepest behind level ground, close to the spot and facing it. Always the same one for the same land. */
function openingOf(w: WildDef, land: Land): Opening {
  const inward = w.yaw + Math.PI; let best: Opening = { x: w.x, z: w.z, yaw: inward, bank: 0 }, most = -Infinity;
  for (let turn = -2; turn <= 2; turn++) {
    const yaw = inward + (turn / 2) * SEEK.turn, s = sin(yaw), c = cos(yaw);
    for (let t = -SEEK.wide; t <= SEEK.wide; t += 2) for (let d = 0; d <= SEEK.deep; d += 0.5) {
      const x = w.x + s * d + c * t, z = w.z + c * d - s * t, h = land(x, z), rise = land(x + s * 2.2, z + c * 2.2) - h; if (rise < 1.4) continue;
      // Both cheeks stand in the bank as well, before it one walks on the level, and further in it does not come down again.
      const cheeks = Math.min(land(x + s * 2.4 + c * 2.6, z + c * 2.4 - s * 2.6), land(x + s * 2.4 - c * 2.6, z + c * 2.4 + s * 2.6)) - h, over = land(x + s * 9, z + c * 9) - h;
      let before = 0; for (const [b, side] of FOOT) before = Math.max(before, Math.abs(land(x - s * b + c * side, z - c * b - s * side) - h) - Math.abs(side) * 0.15);
      const good = Math.min(rise, SEEK.bank + 0.6) * 2 - Math.max(0, SEEK.bank - rise) * 4 + Math.min(cheeks, SEEK.bank) + Math.min(over, 7) * 0.8 - before * 2 - Math.max(0, before - 0.7) * 6 - d * 0.04 - Math.abs(t) * 0.04 - Math.abs(turn) * 0.3;
      if (good <= most) continue;
      let steep = 0; for (let b = 1; b < 11; b += 1.5) steep = Math.max(steep, Math.abs(land(x - s * b, z - c * b) - land(x - s * (b + 1.5), z - c * (b + 1.5))) / 1.5);
      if (good - Math.max(0, steep - 0.45) * 12 > most) { most = good - Math.max(0, steep - 0.45) * 12; best = { x: Math.round(x * 4) / 4, z: Math.round(z * 4) / 4, yaw, bank: Math.min(rise, over) }; }
    }
  }
  return best;
}
export function planDelve(w: WildDef, land: Land, wet: boolean): DelvePlan {
  const m = openingOf(w, land), top = land(m.x, m.z), s = sin(m.yaw), c = cos(m.yaw), dice = mulberry32(hashString(`cave ${w.id}`)), first = Math.floor(dice() * WAYS.length);
  let best: { way: Way; side: 1 | -1; deep: number; cover: number } | null = null;
  // Whichever of them has the most rock over it; the first one that has enough will do.
  for (let k = 0; k < WAYS.length && !(best && best.cover >= 1.2); k++) for (const side of dice() < 0.5 ? [1, -1] as const : [-1, 1] as const) for (const deep of [1, 1.25, 1.5]) {
    const way = WAYS[(first + k) % WAYS.length]!; let cover = Infinity;
    for (const q of [...way.main, ...way.side, ...way.also ?? []]) if (q[0] >= 9) { const t = q[1] * side; for (const [a, b] of [[0, 0], [q[3], 0], [-q[3], 0], [0, q[3]], [0, -q[3]]] as const) cover = Math.min(cover, land(m.x + s * (q[0] + a) + c * (t + b), m.z + c * (q[0] + a) - s * (t + b)) - (top - q[2] * deep + q[4])); }
    if (!best || cover > best.cover + 0.01) best = { way, side, deep, cover };
    if (best.cover >= 1.2) break;
  }
  const { way, side, deep, cover } = best!, at = (q: readonly [number, number, ...number[]]): [number, number] => [m.x + s * q[0] + c * q[1] * side, m.z + c * q[0] - s * q[1] * side];
  const knots = (l: readonly Step[]): Knot[] => l.map((q) => { const [x, z] = at(q); return [x, z, top - q[2] * (q[0] < 9 ? 1 : deep), q[3], q[4]]; }), room = (q: Step): CaveRoom => { const [x, z] = at(q); return { x, z, r: q[3] - 1.6 }; };
  const heart = way.main.at(-1)!, second = way.main[way.second]!, pool = wet ? { ...room(second), r: 3.4 } : null, poolAt = pool && { x: pool.x + s * 3.4, z: pool.z + c * 3.4, r: pool.r, under: second[2] * deep + 0.5 };
  return {
    mouths: [{ id: w.id, x: m.x, z: m.z, yaw: m.yaw, half: 1.8, from: 0, to: 1 }], bank: m.bank, cover, pool: poolAt,
    shape: { rough: 0.8 + dice() * 0.2, seed: hashString(w.id) % 997, arms: [knots(way.main), knots(way.side), ...(way.also ? [knots(way.also)] : [])], pillars: way.pillars.map(([a, b, r]) => { const [x, z] = at([a, b]); return [x, z, r] as const; }), ...(poolAt ? { shelves: [{ x: poolAt.x, z: poolAt.z, r: poolAt.r - 0.4, y: top - second[2] * deep - 1.2, slope: 2.6 }] } : {}) },
    rooms: { way: way.main.filter((_, i) => i > 2 && i !== way.first && i !== way.second && i < way.main.length - 1).map(room), first: room(way.main[way.first]!), second: room(second), side: room(way.side.at(-1)!), heart: room(heart) },
    line: way.main.slice(1).map(at),
  };
}
/** Between the first step into the hill and the end of it, along the middle: for whoever wants to know how long it is. */
export const delveLong = (p: DelvePlan): number => p.line.reduce((d, q, i) => (i ? d + hypot(q[0] - p.line[i - 1]![0], q[1] - p.line[i - 1]![1]) : 0), 0);

/** Which country it lies in only the land knows, and this file may not ask it (the land asks this one for its caves): whoever knows says so here (delves.ts). */
export const ASKS: { wet: (w: WildDef) => boolean } = { wet: () => false };
export const FRONT_CAVES: readonly DelveDef[] = FRONT_PLAN.wilds.filter((w) => (w.kind as string) === 'cave').map((w) => ({ id: w.id, name: 'A Cave', zone: 'continent', sheet: 1, wild: w, plan: (land) => planDelve(w, land, ASKS.wet(w)) }));
