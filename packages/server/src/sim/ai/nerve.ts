import { xFor, CRIES, leashOf } from '@frontier/shared';
import type { EnemyEntity, PlayerEntity } from '../entities.ts';
import { emitAt, girth, type Zone } from '../zone.ts';
import { currentFoe } from './senses.ts';
import { steerToward } from './steering.ts';
import { stopMoving, type AiState } from './types.ts';

/**
 * People are not wolves. Whoever of them sees somebody first tells the others, at the top of his voice, and about every
 * other one has had enough when there is little left of him: he runs, without looking round, and comes back when nobody
 * has caught him. While he runs he hits nobody, so it costs a beginner a few steps and never his life. In Briarvale only, and
 * nobody is fetched: the shout is for those who would have come anyway.
 */
const BREAKS_BELOW = 0.28, BREAKS_SHARE = 0.5, RUNS_MS = 3600;
/** Faster than he strolls, slower than somebody who means to catch him. */
const RUN_RUSH = 0.4;
/** One voice at a time in anybody's ears. */
const QUIET_MS = 7000;
/** Further from home than this share of his leash he bends back towards it: giving up on the fight would heal him. */
const BENDS_AT = 0.45;

const quiet = new WeakMap<PlayerEntity, number>();
/** Who has run in this life already: nobody does it twice. */
const ran = new WeakSet<EnemyEntity>();
const dice = (e: EnemyEntity, salt: number): number => { let h = Math.imul(e.id * 7919 + salt * 104_729, 0x9e3779b1); h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; return (h >>> 0) / 4294967296; };

function shout(zone: Zone, e: EnemyEntity, p: PlayerEntity, what: 'sees' | 'breaks' | 'turns', always = false): void {
  const lines = CRIES[e.def.id]?.[what];
  if (!lines || (!always && zone.now < (quiet.get(p) ?? 0))) return;
  quiet.set(p, zone.now + QUIET_MS);
  emitAt(zone, { e: 'say', id: e.id, text: lines[Math.floor(dice(e, what.length + (zone.tick >> 5)) * lines.length)]!, aside: true }, e.move.x, e.move.z);
}

/** Called when it has been pulled and knows by whom. */
export function noticed(zone: Zone, e: EnemyEntity, p: PlayerEntity): void { if (zone.vale) shout(zone, e, p, 'sees'); }

/** Is this the moment? */
export function losesNerve(zone: Zone, e: EnemyEntity): boolean {
  if (!zone.vale || e.hp > e.stats.maxHp * BREAKS_BELOW || e.def.rank !== 'normal' || !CRIES[e.def.id] || e.summoner !== null || e.march || e.casting || ran.has(e)) return false;
  ran.add(e);
  return dice(e, 5) < BREAKS_SHARE;
}

export const breakState: AiState = {
  enter(zone, e) {
    e.ai.until = zone.now + RUNS_MS; e.ai.side = 0; e.ai.rush = RUN_RUSH;
    const p = e.target === null ? undefined : zone.players.get(e.target);
    if (p) shout(zone, e, p, 'breaks', true);
  },
  tick(zone, e) {
    const { ai, move, home } = e;
    ai.usefulAt = ai.provokedAt = ai.reachedAt = zone.now;
    const foe = currentFoe(zone, e);
    if (!foe) return 'evade';
    if (zone.now >= ai.until) { stopMoving(ai); shout(zone, e, foe, 'turns', true); return 'chase'; }
    const fx = xFor(move.x, foe.move.x), hx = xFor(move.x, home.x), d = Math.hypot(move.x - fx, move.z - foe.move.z) || 1, out = Math.hypot(move.x - hx, move.z - home.z), bend = Math.max(0, out / leashOf(e.def).soft - BENDS_AT) * 3;
    let x = (move.x - fx) / d, z = (move.z - foe.move.z) / d;
    if (bend > 0 && out > 1) { x += ((hx - move.x) / out) * bend; z += ((home.z - move.z) / out) * bend; }
    const dir = steerToward(zone.collision, move.x, move.z, move.x + x * 8, move.z + z * 8, girth(zone, e), ai.side);
    ai.side = dir.side; ai.wishX = dir.x; ai.wishZ = dir.z; ai.wishPace = dir.x === 0 && dir.z === 0 ? 0 : 1; ai.rush = RUN_RUSH;
    if (ai.wishPace > 0) ai.lookYaw = Math.atan2(dir.x, dir.z);
    return null;
  },
};
