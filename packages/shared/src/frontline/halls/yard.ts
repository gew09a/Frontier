import { cos, sin } from '../../exact.ts';
import type { Structure, StructureKind } from '../../frontier/layout.ts';
import { hashString } from '../../rng.ts';
import type { Gift, HallDef } from './types.ts';
import type { WireHall } from './wire.ts';

/**
 * What stands before the door of a hall, so that one sees from the road how things are with it: while it gives them something fires burn and carts wait; once
 * it has been cleared the fires are out; and when it is broken for good our banner stands there. Server and page both ask this, or they would bump into different walls.
 */
export type HallLook = 'works' | 'cold' | 'broken';
export const lookOf = (w: Pick<WireHall, 'cold' | 'broken'>): HallLook => (w.broken ? 'broken' : w.cold ? 'cold' : 'works');
/** What it is while it works, and once it is cold (null: gone). Metres right of whoever comes out, and ahead of him; the way itself stays free. */
type Thing = readonly [works: StructureKind, cold: StructureKind | null, x: number, z: number, yaw?: number];
const FIRES: readonly Thing[] = [['ember_brazier', null, -4.4, 6.4], ['ember_brazier', null, 4.4, 6.4], ['war_banner', 'war_banner', -5.6, 9.4], ['war_banner', 'war_banner', 5.6, 9.4]];
const YARD: Readonly<Record<Gift, readonly Thing[]>> = {
  feeds: [...FIRES, ['cart', 'cart', -8.6, 7.4, 0.5], ['crates', null, -10.6, 10.6], ['cart', null, 9, 11, -0.7], ['campfire', 'char_ring', -7.4, 13.6]],
  arms: [...FIRES, ['clamp', 'drawn_clamp', -12, 11.5], ['coal_sacks', 'coal_sacks', -8, 6.6], ['weapon_rack', null, 8.4, 7.4, -0.8], ['campfire', 'char_ring', 8.6, 13]],
  mends: [...FIRES, ['war_tent', 'war_tent', -9.4, 11, 1.1], ['war_tent', 'war_tent', 9.4, 11, -1.1], ['campfire', 'char_ring', -5, 14.4]],
};
const OURS: readonly Thing[] = [['banner', null, 4.8, 7], ['rubble', null, -7.6, 8.6], ['char_ring', null, -7.4, 13.6]];
export function hallYard(h: HallDef, look: HallLook): Structure[] {
  const { x, z, yaw } = h.at, s = sin(yaw), c = cos(yaw);
  return (look === 'broken' ? OURS : YARD[h.gift]).flatMap(([works, cold, dx, dz, turn = 0], i): Structure[] => { const kind = look === 'cold' ? cold : works; return kind ? [{ kind, x: x + dx * c + dz * s, z: z - dx * s + dz * c, yaw: yaw + turn, s: 1, seed: hashString(`${h.id} ${i}`) }] : []; });
}
export const hallYardKey = (id: string): string => `hall:${id}`;
