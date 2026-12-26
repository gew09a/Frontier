import { OUT_OF_SIGHT_M, lineOfSightBlocked, pastimesOf, type EnemyDef } from '@frontier/shared';
import { isClear } from './ai/steering.ts';
import { nearbySafe } from './safe.ts';
import type { Zone } from './zone.ts';

/**
 * Nobody comes back to life in front of somebody's eyes. Where one can see the place somebody belongs to, he comes out from behind
 * something in the neighbourhood and walks home; what lives in the ground, or lay in it, comes out of that. Only on bare ground,
 * with nothing to come from, he is simply there (and the client weaves him in).
 *
 * When he comes does not change, nor who he is, nor where he belongs.
 */
export type Whence = { x: number; z: number; rises: boolean };

/** So far from home he sets out at most, and at least; and so far from everybody, or it would be an ambush. */
const NEAR_M = 13, FAR_M = 44, FROM_PEOPLE_M = 27, TRIES = 16;
/** What he may have to walk round on his way: a tree or two, no house. */
const STEP_M = 1.4, IN_THE_WAY = 3, BANK_M = 1.2;

/** Dice of its own, so that it does not change the luck of anybody's fight who comes from where. */
function dice(seed: number): () => number {
  let h = Math.imul(seed | 0, 0x9e3779b1) >>> 0;
  return () => { h = (h + 0x6d2b79f5) >>> 0; let t = Math.imul(h ^ (h >>> 15), h | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Null: nobody looks, or there is nowhere to come from. */
export function whence(zone: Zone, def: EnemyDef, x: number, z: number, roam: number, seed: number): Whence | null {
  const eyes = [...zone.players.values()].map((p) => p.move).filter((m) => (m.x - x) ** 2 + (m.z - z) ** 2 < (OUT_OF_SIGHT_M + FAR_M) ** 2);
  const seen = (px: number, pz: number): boolean => eyes.some((m) => (m.x - px) ** 2 + (m.z - pz) ** 2 < OUT_OF_SIGHT_M ** 2 && !lineOfSightBlocked(zone.collision, m.x, m.z, px, pz));
  if (eyes.length === 0 || !seen(x, z)) return null;
  if (pastimesOf(def).some((p) => p.doing === 'buried')) return { x, z, rises: true };
  if (roam <= 0 || def.speed === 0) return null;
  const roll = dice(seed);
  for (let i = 0; i < TRIES; i++) {
    const a = roll() * Math.PI * 2, d = NEAR_M + (FAR_M - NEAR_M) * roll(), px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d;
    if (eyes.some((m) => (m.x - px) ** 2 + (m.z - pz) ** 2 < FROM_PEOPLE_M ** 2) || !isClear(zone.collision, px, pz, def.radius + 0.3, nearbySafe(zone, px, pz)) || !leads(zone, px, pz, x, z, def.radius) || seen(px, pz)) continue;
    return { x: px, z: pz, rises: false };
  }
  return null;
}

/** Can one walk from here to there, more or less straight? */
function leads(zone: Zone, ax: number, az: number, bx: number, bz: number, r: number): boolean {
  const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / STEP_M)), { collision } = zone;
  let was = collision.height(ax, az), blocked = 0;
  for (let i = 0; i <= n; i++) {
    const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n, y = collision.height(x, z);
    if (Math.abs(y - was) > BANK_M || (collision.water?.(x, z)?.depth ?? 0) > 0.3 || (!isClear(collision, x, z, r) && ++blocked > IN_THE_WAY)) return false;
    was = y;
  }
  return true;
}
