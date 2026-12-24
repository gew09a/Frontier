import { kindOfBody } from '@frontier/shared';
import { die } from '../combat/death.ts';
import { emitFire } from '../combat/effects.ts';
import type { EnemyEntity, Entity, PlayerEntity } from '../entities.ts';
import { nearbySafe } from '../safe.ts';
import { girth, rouse, type Zone } from '../zone.ts';
import { steerToward } from './steering.ts';
import { requestState, stopMoving, type AiState } from './types.ts';

/**
 * Wolves live off something, and it is not players. Now and then a pack that has nothing better to do goes for a
 * boar or a ram, within sight of somebody: without anyone to see it nothing of the kind happens. The prey runs,
 * and about every other time it gets away. Whoever steps in between has both of them on his hands.
 */
const EVERY_MS = 50_000, SEEN_FROM = 24, SEEN_TO = 52, PREY_FROM = 6, PREY_TO = 31;
/** The prey keeps up this share of its best pace, the hunters all of theirs. */
const PREY_PACE = 0.74;
/** They run as long as it takes to make up what is between them, and a little more; for prey that was never meant to be caught, not that long. */
const CLOSING_MPS = 2.2, SPARE_MS = 4000, TIRED_MS = 7500, ESCAPES = 0.42;
/** Further than this from whoever is watching, the prey turns back in a bow: a hunt behind the hill is no hunt. */
const BENDS_M = 36;
const WAYS_OUT = [0, 1, -1, 1.9, -1.9, 2.7] as const;
const BITE_M = 2.1, BITE_EVERY_MS = 750, BITES = 3, FEED_MS = 21_000;

interface Hunt { prey: number; /** Who is there to see it. */ by: number; pack: number[]; until: number; escapes: boolean; bites: number }
const hunts = new WeakMap<Zone, Map<number, Hunt>>();
const next = new WeakMap<PlayerEntity, number>();
const near: Entity[] = [], pack: EnemyEntity[] = [];

const free = (e: Entity, kind: 'hunter' | 'prey'): e is EnemyEntity => {
  if (e.kind !== 'enemy' || e.state !== 'idle' || e.threat.entries.size > 0 || e.march || e.summoner !== null || e.def.rank !== 'normal' || e.roam <= 0 || (e.ai.state !== 'idle' && e.ai.state !== 'roam')) return false;
  const k = kindOfBody(e.def); return kind === 'hunter' ? k === 'pack' : k === 'rooter' || k === 'grazer';
};
const apart = (a: Entity, b: Entity): number => Math.hypot(a.move.x - b.move.x, a.move.z - b.move.z);
const huntOf = (zone: Zone, id: number): Hunt | undefined => hunts.get(zone)?.get(id);

/** Zone system, once a second. Who was just here waits a little before the first. */
export function runHunts(zone: Zone): void {
  if (zone.tick % 20 !== 7 || !zone.sleeps || zone.dungeon) return;
  for (const p of zone.players.values()) {
    const due = next.get(p);
    if (due === undefined) { next.set(p, zone.now + 12_000 + (p.id % 7) * 1500); continue; }
    if (zone.now < due) continue;
    next.set(p, zone.now + (begin(zone, p) ? EVERY_MS + (p.id % 5) * 4000 : 9000));
  }
  const all = hunts.get(zone);
  if (all) for (const [id, h] of all) if (zone.now > h.until + FEED_MS + 10_000) all.delete(id);
}

/** The prey, or null: nobody hungry within sight of them, or nothing to eat. */
export function begin(zone: Zone, p: PlayerEntity): EnemyEntity | null {
  let asked = 0;
  for (const e of zone.grid.query(p.move.x, p.move.z, SEEN_TO, near)) {
    if (!free(e, 'hunter')) continue;
    const d = apart(e, p); if (d < SEEN_FROM || d > SEEN_TO) continue;
    // Five of them may look for something to eat; who is still hungry then asks again later.
    if (++asked > 5) break;
    let prey: EnemyEntity | null = null, best = PREY_TO;
    for (const o of zone.grid.query(e.move.x, e.move.z, PREY_TO, [])) if (free(o, 'prey') && o.level <= e.level + 2 && apart(o, e) > PREY_FROM && apart(o, e) < best && apart(o, p) > SEEN_FROM * 0.7 && apart(o, p) < SEEN_TO) { prey = o; best = apart(o, e); }
    if (!prey) continue;
    pack.length = 0; pack.push(e);
    for (const o of zone.grid.query(e.move.x, e.move.z, 9, [])) if (o !== e && free(o, 'hunter') && o.def.id === e.def.id) pack.push(o);
    const escapes = (Math.imul(prey.id * 31 + zone.tick, 0x9e3779b1) >>> 0) / 4294967296 < ESCAPES;
    const h: Hunt = { prey: prey.id, by: p.id, pack: pack.map((o) => o.id), until: zone.now + (escapes ? TIRED_MS : SPARE_MS + (best / CLOSING_MPS) * 1000), escapes, bites: 0 };
    let all = hunts.get(zone); if (!all) hunts.set(zone, all = new Map());
    all.set(prey.id, h); for (const o of pack) { all.set(o.id, h); rouse(zone, o); requestState(o, 'hunt'); }
    rouse(zone, prey); requestState(prey, 'flee');
    return prey;
  }
  return null;
}

function run(zone: Zone, e: EnemyEntity, x: number, z: number, pace: number): void {
  const { ai, move } = e, dir = steerToward(zone.collision, move.x, move.z, x, z, girth(zone, e), ai.side, nearbySafe(zone, move.x, move.z));
  ai.side = dir.side; ai.wishX = dir.x; ai.wishZ = dir.z; ai.wishPace = dir.x === 0 && dir.z === 0 ? 0 : pace; ai.rush = 1;
  if (dir.x !== 0 || dir.z !== 0) ai.lookYaw = Math.atan2(dir.x, dir.z);
}

/** What is left of it is dinner; whoever was too late sits down as well. */
function feed(zone: Zone, h: Hunt, prey: Entity): void {
  for (const id of h.pack) {
    const e = zone.enemies.get(id);
    if (!e || e.state !== 'idle' || e.ai.state !== 'hunt') continue;
    e.ai.errand = { doing: 'feed', until: zone.now + FEED_MS + (e.id % 4) * 900, yaw: Math.atan2(prey.move.x - e.move.x, prey.move.z - e.move.z) };
    requestState(e, 'idle');
  }
}

export const huntState: AiState = {
  enter(_zone, e) { e.ai.rush = 1; e.nextSwingAt = 0; },
  tick(zone, e) {
    const h = huntOf(zone, e.id), prey = h && zone.enemies.get(h.prey);
    if (!h || !prey || prey.state !== 'idle' || zone.now > h.until) { e.ai.rush = 0; stopMoving(e.ai); return 'roam'; }
    const d = apart(e, prey), reach = BITE_M + prey.radius;
    if (d > reach) { run(zone, e, prey.move.x, prey.move.z, h.escapes && d < 6 ? 0.8 : 1); return null; }
    stopMoving(e.ai); e.ai.lookYaw = Math.atan2(prey.move.x - e.move.x, prey.move.z - e.move.z);
    if (zone.now < e.nextSwingAt) return null;
    e.nextSwingAt = zone.now + BITE_EVERY_MS + (e.id % 3) * 90;
    emitFire(zone, e, null, prey.id, zone.now + e.def.auto.impactDelayMs);
    if (++h.bites >= BITES) { die(zone, prey, e.id); feed(zone, h, prey); }
    return null;
  },
};

/** Away from whoever is closest behind it, and not into a town. Whatever is caught by a leg stands and squeals. */
export const fleeState: AiState = {
  enter(_zone, e) { e.ai.rush = 1; },
  tick(zone, e) {
    const h = huntOf(zone, e.id);
    let hunter: EnemyEntity | null = null, d = Infinity;
    for (const id of h?.pack ?? []) { const o = zone.enemies.get(id); if (o && o.ai.state === 'hunt' && apart(o, e) < d) { hunter = o; d = apart(o, e); } }
    if (!h || !hunter || zone.now > h.until) { e.ai.rush = 0; stopMoving(e.ai); return 'roam'; }
    if (h.bites > 0) { stopMoving(e.ai); return null; }
    const dx = (e.move.x - hunter.move.x) / Math.max(0.1, d), dz = (e.move.z - hunter.move.z) / Math.max(0.1, d), bend = Math.sin(zone.now / 700 + e.id) * 0.5;
    let ax = dx - dz * bend, az = dz + dx * bend;
    const p = zone.players.get(h.by), out = p ? apart(e, p) : 0;
    if (p && out > BENDS_M) { const k = Math.min(1.4, (out - BENDS_M) / 10); ax += ((p.move.x - e.move.x) / out) * k; az += ((p.move.z - e.move.z) / out) * k; }
    const a = Math.atan2(ax, az);
    // Straight away if it can; with its back to a rock, whichever way is open.
    for (const off of WAYS_OUT) { run(zone, e, e.move.x + Math.sin(a + off) * 8, e.move.z + Math.cos(a + off) * 8, h.escapes ? 1 : PREY_PACE); if (e.ai.wishPace > 0) break; }
    return null;
  },
};
