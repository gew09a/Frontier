import { cos, hypot, sin } from '../exact.ts';
import { FOOTPRINTS, type Structure } from '../frontier/layout.ts';

/**
 * Whose door is open, and over which door hangs what sign. One rule for every town and every farm: a house is open when
 * there is something to go in for, and a sign says what one gets behind it. Everything else is somebody's home, with the
 * door shut, as doors are.
 */
/** What hangs over a door; the client has a picture for each (kit/signs.ts). */
export type SignOf = 'weapons' | 'armor' | 'general' | 'herbs' | 'fish' | 'inn' | 'magic';
/** Somebody one has business with, where he stands by day. */
export interface Keeper { readonly x: number; readonly z: number; /** What one can buy or learn from him; null for somebody one only talks to. */ readonly sign: SignOf | null }

/** Open wherever they stand: a roof for everybody, a hall that has no door, or something to find. */
const PUBLIC: ReadonlySet<string> = new Set(['inn', 'guildhall', 'chapel', 'smithy', 'stables', 'barn', 'windmill', 'mage_tower', 'harbour_house', 'crypt', 'keep', 'broken_tower', 'burnt_frame']);
/** Where people live. */
const HOMES: ReadonlySet<string> = new Set(['cottage', 'longhouse', 'townhouse', 'fine_house', 'lodge']);
/** Built to go in at a door. */
export const hasDoor = (kind: string): boolean => PUBLIC.has(kind) || HOMES.has(kind) || /^(store|armory|storehouse|warehouse|watch_house)$/.test(kind);
/** So far from his own door somebody still stands before his house. */
const BEFORE_M = 9, /** and who sells nothing so far from where he lives. */ AT_HOME_M = 12;
/** One home in so many has somebody in who does not mind. */
const ONE_IN = 4;
/** A house's own number, from where it stands: the same on both sides, and the same tomorrow. */
const dice = (s: Structure): number => { const v = sin(s.x * 12.9898 + s.z * 78.233) * 43758.5453; return v - Math.floor(v); };
export interface Doors { readonly open: ReadonlySet<Structure>; readonly signs: ReadonlyMap<Structure, SignOf> }

/** `town`: homes that belong together; in each of these some stand open. A farm by itself opens for whoever lives there and has something to say. */
export function doorsOf(houses: readonly Structure[], keepers: readonly Keeper[], town: (s: Structure) => string | null = () => null): Doors {
  const open = new Set<Structure>(), signs = new Map<Structure, SignOf>(), doors = houses.filter((s) => hasDoor(s.kind)).map((s) => { const f = FOOTPRINTS[s.kind], out = (f.k === 'box' ? f.hz : f.k === 'circle' ? f.r * s.s : 2.6) + 0.8; return { s, x: s.x + sin(s.yaw) * out, z: s.z + cos(s.yaw) * out }; });
  for (const d of doors) if (PUBLIC.has(d.s.kind)) open.add(d.s);
  // Whoever sells has the nearest house nobody else sells from; whoever only talks is at home next to where he stands.
  for (const k of [...keepers].sort((a, b) => (a.sign === null ? 1 : 0) - (b.sign === null ? 1 : 0))) {
    let best: (typeof doors)[number] | null = null, near = k.sign === null ? AT_HOME_M : BEFORE_M;
    for (const d of doors) { const off = Math.min(hypot(d.x - k.x, d.z - k.z), hypot(d.s.x - k.x, d.s.z - k.z)); if (off < near && !(k.sign !== null && signs.has(d.s)) && fits(d.s.kind, k.sign)) { near = off; best = d; } }
    if (best) { open.add(best.s); if (k.sign !== null) signs.set(best.s, k.sign); }
  }
  const towns = new Map<string, Structure[]>();
  for (const { s } of doors) { const t = HOMES.has(s.kind) ? town(s) : null; if (t !== null) { const l = towns.get(t); if (l) l.push(s); else towns.set(t, [s]); } }
  for (const list of towns.values()) { const free = Math.max(1, Math.round(list.length / ONE_IN)), shut = list.filter((s) => !open.has(s)).sort((a, b) => dice(a) - dice(b)); for (const s of shut.slice(0, Math.max(0, free))) open.add(s); }
  return { open, signs };
}
/** Beds at the inn, spells in a tower, swords at the forge; anything else is sold from any house. */
function fits(kind: string, sign: SignOf | null): boolean {
  if (sign === null) return HOMES.has(kind) || PUBLIC.has(kind);
  if (sign === 'inn') return kind === 'inn'; if (sign === 'magic') return kind === 'mage_tower'; if (sign === 'weapons') return kind === 'smithy' || kind === 'store'; if (sign === 'armor') return kind === 'armory' || kind === 'store' || kind === 'smithy';
  return kind !== 'inn' && kind !== 'mage_tower' && kind !== 'smithy' && kind !== 'armory' && kind !== 'guildhall' && kind !== 'chapel' && kind !== 'stables' && kind !== 'barn' && kind !== 'crypt' && kind !== 'keep' && kind !== 'broken_tower' && kind !== 'burnt_frame' && kind !== 'windmill';
}
