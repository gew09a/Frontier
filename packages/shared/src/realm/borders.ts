import { atan2, hypot } from '../exact.ts';
import { CELL_M, type RegionId } from '../continent/api.ts';
import { BOOKS } from './books.ts';
import { edgeAt, type Outline } from './outline.ts';
import { planOf, type RealmSpawn } from './plan.ts';

/**
 * Where a country of beginners lies beside one of old hands. The nearer the border, the more often somebody of level eighteen
 * would stand beside a place meant for level ten; people who do what they were sent for would die there without having seen from
 * what. So whoever is that much stronger than a neighbour's place lets everybody pass who comes near it, and fights when attacked.
 */
const NEAR_M = 70, STRONGER = 5;
interface Weak { region: RegionId; top: number; o: Outline }
let weak: Map<string, Weak[]> | null = null, weakFor: unknown = null;
const G = 256, key = (x: number, z: number): string => `${Math.floor(x / G)},${Math.floor(z / G)}`;
function placesBy(land: unknown): Map<string, Weak[]> {
  if (weak && weakFor === land) return weak;
  weak = new Map(); weakFor = land;
  for (const b of BOOKS) for (const p of planOf(b.id)?.places.values() ?? []) {
    if (!p.hub && !p.row.levels) continue;
    // A town is there for those who have just arrived.
    const one: Weak = { region: b.id, top: p.row.levels ? p.row.levels[1] : b.def.levels[0] + 2, o: p.outline }, r = p.outline.r * 1.6 + NEAR_M;
    for (let x = Math.floor((one.o.x - r) / G); x <= Math.floor((one.o.x + r) / G); x++) for (let z = Math.floor((one.o.z - r) / G); z <= Math.floor((one.o.z + r) / G); z++) { const k = `${x},${z}`, l = weak.get(k); if (l) l.push(one); else weak.set(k, [one]); }
  }
  return weak;
}
/** The same people, and those too strong for whoever comes past here look the other way. Whoever has a name stays as they are. */
export function neighbourly(list: readonly RealmSpawn[], cx: number, cz: number, land: unknown): readonly RealmSpawn[] {
  if (list.length === 0) return list;
  const by = placesBy(land); if (![[0, 0], [CELL_M, 0], [0, CELL_M], [CELL_M, CELL_M]].some(([x, z]) => by.has(key(cx * CELL_M + x!, cz * CELL_M + z!)))) return list;
  return list.map((s) => {
    if (s.mild || s.named) return s;
    const home = s.enemy.slice(0, s.enemy.indexOf(':'));
    return (by.get(key(s.x, s.z)) ?? []).some((p) => p.region !== home && s.level >= p.top + STRONGER && hypot(s.x - p.o.x, s.z - p.o.z) < edgeAt(p.o, atan2(s.x - p.o.x, s.z - p.o.z)) + NEAR_M) ? { ...s, mild: true } : s;
  });
}
