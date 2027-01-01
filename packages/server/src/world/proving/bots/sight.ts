import { ENEMY_ABILITIES, insideShape } from '@frontier/shared';
import type { Telegraph } from '../../../sim/combat/model.ts';
import type { EnemyEntity, PlayerEntity } from '../../../sim/entities.ts';
import type { Zone } from '../../../sim/zone.ts';
import type { Spot } from './ways.ts';

/** What everybody on the field sees alike: looked up once in a step for all twenty-five. */
export interface Sight { readonly foes: readonly EnemyEntity[]; readonly friends: readonly PlayerEntity[]; readonly tanks: readonly PlayerEntity[] }
/** By the first thing one learns on that way: what comes later most have not got yet. */
export const isTank = (p: PlayerEntity): boolean => p.build.known.brace !== undefined, isMender = (p: PlayerEntity): boolean => p.build.known.arcane_mend !== undefined;
const last = new WeakMap<Zone, { tick: number; sight: Sight }>();
export function sightOf(zone: Zone): Sight {
  const had = last.get(zone);
  if (had?.tick === zone.tick) return had.sight;
  const friends = [...zone.players.values()].filter((p) => p.state !== 'dead' && !zone.duel!.watches(p.id)), foes = [...zone.enemies.values()].filter((e) => e.state !== 'dead' && !e.friend);
  const sight: Sight = { foes, friends, tanks: friends.filter(isTank).sort((a, b) => a.id - b.id) };
  last.set(zone, { tick: zone.tick, sight });
  return sight;
}

/** One takes a little more room than one needs. */
const MARGIN = 0.9;
export const isUnderIt = (t: Telegraph, s: Spot, margin = MARGIN): boolean => insideShape(t.shape, t.x, t.z, t.yaw, s.x, s.z, margin);
/** A storm in which one has to run to somebody is no reason to run away from him. */
const RINGS = [1.5, 3, 4.5, 6, 8, 10, 13, 16, 20], ROUND = 14;
/** The nearest place where nothing comes down, as good as possible by his own measure: `good` is metres he would walk for it. */
export function wayOut(from: Spot, under: readonly Telegraph[], inside: (s: Spot) => boolean, good: (s: Spot) => number): Spot | null {
  let best: Spot | null = null, most = -Infinity;
  for (const r of RINGS) {
    for (let i = 0; i < ROUND; i++) {
      const a = (i * Math.PI * 2) / ROUND + r, s = { x: from.x + Math.sin(a) * r, z: from.z + Math.cos(a) * r };
      if (!inside(s) || under.some((t) => isUnderIt(t, s))) continue;
      const v = good(s) * 0.35 - r;
      if (v > most) { most = v; best = s; }
    }
    // Farther out nothing can be better any more by enough.
    if (best && r >= 6) break;
  }
  return best;
}
/** Somebody in front of him would be struck by what he does before him. */
export const strikesAhead = (e: EnemyEntity): boolean => e.def.rank !== 'normal' || e.def.abilities.some((id) => ENEMY_ABILITIES[id]?.area.k === 'frontCone');
