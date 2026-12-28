import type { RegionId } from '../continent/api.ts';
import type { HoldDef, HoldId, HoldKind } from '../war/types.ts';
import { FRONT_PLAN } from './plan.ts';
import type { NodeDef, NodeId } from './types.ts';
import type { FrontCountry } from './world.ts';

/**
 * Who stands on the Far Shore on the first morning, in the words of the old war (shared/war): a place of theirs at every
 * node but the portal, with a captain and a fire, and a small one at each of its outer camps. So they are fought, taken
 * and wanted back by the rules that are there already, until the war for nodes takes their place.
 */
export interface HoldRow extends Omit<HoldDef, 'feeds'> { from: HoldId | null }
const COUNTRY: Readonly<Record<NodeId, FrontCountry>> = { n0: 'f_strand', n1: 'f_strand', n2: 'f_longgrass', n3: 'f_bellows', n4: 'f_underbough', n5: 'f_longgrass', n6: 'f_shoulder', n7: 'f_shoulder', n8: 'f_seat' };
const LEVEL: readonly number[] = [12, 12, 15, 17, 19];
/** Who sends the bread: from the seat outwards. */
const FROM: Readonly<Partial<Record<NodeId, NodeId>>> = { n1: 'n3', n2: 'n5', n3: 'n6', n4: 'n7', n5: 'n6', n6: 'n8', n7: 'n8' };
const KIND: readonly HoldKind[] = ['camp', 'camp', 'fort', 'fort', 'stronghold'], ROOM: readonly number[] = [26, 30, 38, 40, 62];
const CAMP_NAMES: Readonly<Partial<Record<NodeId, readonly string[]>>> = {
  n1: ['The Cliff Fire', 'The Lower Stair', 'The Net Sheds'], n2: ['The Salt Lick', 'The Branding Ground', 'The Far Pens'], n3: ['The Cinder Heap', 'The Ore Road', 'The Cold Furnace'], n4: ['The Bark Yard', 'The Long Saw', 'Rootfall'],
  n5: ['The West Bank', 'The Reed Watch', 'The Toll Stones'], n6: ['The Wind Wall', 'The Goat Track', 'The Broken Step'], n7: ['The Lamp Oil', 'The Blue Steps', 'The Tarn Watch'], n8: ['The Outer Yard', 'The Spear Racks', 'The Kennels'],
};
const row = (n: NodeDef, id: HoldId, kind: HoldKind, name: string, at: { x: number; z: number; yaw: number }, r: number, from: HoldId | null): HoldRow => ({ id, region: COUNTRY[n.id] as string as RegionId, kind, name, x: at.x, z: at.z, yaw: at.yaw, r, level: LEVEL[n.ring]!, from });
export const FRONT_HOLDS: readonly HoldRow[] = FRONT_PLAN.nodes.filter((n) => n.ring > 0).flatMap((n) => [
  row(n, n.id, KIND[n.ring]!, n.name, n.banner, ROOM[n.ring]!, FROM[n.id] ?? null),
  ...n.camps.map((c, i) => row(n, `${n.id}_camp_${i + 1}`, i % 2 ? 'watch' : 'camp', CAMP_NAMES[n.id]?.[i] ?? `Camp ${i + 1}`, c, i % 2 ? 16 : 20, n.id)),
]);
/** The way each of them is fed and marched against, from whoever sends to whoever gets: along the roads, or straight to a camp. */
export function frontHoldWays(): Readonly<Record<string, readonly number[]>> {
  const out: Record<string, readonly number[]> = {}, node = new Map(FRONT_PLAN.nodes.map((n) => [n.id as string, n]));
  for (const h of FRONT_HOLDS) {
    if (!h.from) continue;
    const a = node.get(h.from)!, way = FRONT_PLAN.ways.find((w) => (w.a === h.from && w.b === h.id) || (w.b === h.from && w.a === h.id));
    const pts = way ? (way.a === h.from ? way.points : [...way.points].reverse()) : [[a.x, a.z], [h.x, h.z]] as const;
    out[h.id] = pts.flatMap(([x, z]) => [x, z]);
  }
  return out;
}
