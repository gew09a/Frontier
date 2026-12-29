import type { ClassId } from '../../data/types.ts';
import { PER_POINT, itemPoints } from '../../items/budget.ts';
import { PLAIN_SHARES, WEAPON_POWER, isArm, makerOf, type Shares } from '../../items/profiles.ts';
import type { ItemBase, ItemStats } from '../../items/types.ts';
import { BASE_LEVEL, BODY_HEALTH, bodyShare } from './scale.ts';

/**
 * What a thing of the second world holds, so that whoever puts on a better one sees nothing but gains. Every thing begins as the crude one the
 * camp hands out for its place: some power, some health, and nothing else. Each strength above that adds what the budget has more for it, to
 * whatever the cut wants and has least of so far, and takes nothing back. So a thing of 14 has all that one of 13 of its cut has, and more, and
 * the first ring somebody makes is a gain in every number. (It was +1 power, -2 health, -1 haste, and he thought he had spoilt his iron.)
 */
type Spent = 'crit' | 'haste' | 'guard' | 'spirit' | 'power';
const KINDS: readonly Spent[] = ['power', 'crit', 'haste', 'guard', 'spirit'];
/** So far a thing may run ahead of its budget, in points: a ring gains a third of a point by a strength, and one of power costs a whole one. It is paid back by the next ones. */
const AHEAD = 0.7;

/** Whoever wears it: of what several classes wear the camp has one kind for all of them. */
export const crudeShares = (b: ItemBase, c: ClassId | null = makerOf(b)): Shares => PLAIN_SHARES[c ?? 'anyone'];
const costOf = (o: ItemStats): number => KINDS.reduce((n, k) => n + (o[k] ?? 0) / PER_POINT[k], (o.hp ?? 0) / PER_POINT.hp);

/** The crude one: what everything else is measured by. */
export function crudeStats(b: ItemBase): ItemStats {
  const points = itemPoints(b.slot, BASE_LEVEL, 'common'), power = Math.max(1, Math.floor(points * crudeShares(b).power! + 0.5));
  return { power, hp: Math.max(1, Math.round((points - power) * PER_POINT.hp)) };
}
/** Where the points of a thing this strong ought to lie: by its cut, and the part of it that stands for levels nobody has there (scale.ts). */
function aim(b: ItemBase, strength: number, shares: Shares): Record<string, number> {
  const k = bodyShare(strength), hp = BODY_HEALTH[b.armor ?? (b.classes?.length === 1 ? ({ warrior: 'mail', ranger: 'leather', mage: 'cloth' } as const)[b.classes[0]!] : 'any')], out: Record<string, number> = {};
  for (const [id, v] of Object.entries(shares)) out[id] = v * (1 - k);
  out.power = (out.power ?? 0) + k * (1 - hp); out.hp = (out.hp ?? 0) + k * hp;
  if (isArm(b.slot) && out.power < WEAPON_POWER) { const rest = (1 - WEAPON_POWER) / (1 - out.power); for (const id of Object.keys(out)) out[id] = out[id]! * rest; out.power = WEAPON_POWER; }
  return out;
}
/** `shares`: as a function where they change on the way up, because the stuff does. `quality` and `crumb`: see statsOf in items/generate.ts, which asks this for everything from the crude kit up. */
export function grownStats(b: ItemBase, strength: number, shares: Shares | ((strength: number) => Shares), quality: number, crumb: number): ItemStats {
  const out = crudeStats(b);
  for (let s = BASE_LEVEL + 1; s <= strength; s++) {
    const points = itemPoints(b.slot, s, 'common') * quality, to = aim(b, s, typeof shares === 'function' ? shares(s) : shares);
    let left = points - costOf(out);
    const lack = KINDS.map((k) => [k, (to[k] ?? 0) * points - (out[k] ?? 0) / PER_POINT[k]] as const).filter(([, v]) => v > 0).sort((x, y) => y[1] - x[1]);
    for (const [k, v] of lack) {
      const n = Math.min(Math.floor(v * PER_POINT[k] + crumb), Math.floor((left + (k === 'power' ? AHEAD : 0.1)) * PER_POINT[k]));
      if (n > 0) { out[k] = (out[k] ?? 0) + n; left -= n / PER_POINT[k]; }
    }
    // What is over is health, and there is always a little of it: no strength without a gain.
    out.hp = out.hp! + Math.max(1, Math.round(left * PER_POINT.hp));
  }
  return out;
}
