import { ENEMIES, FINDS, addThreat, foeFor, oneByOne, type FindDef, type FindEffect, type FindId } from '@frontier/shared';
import { requestState } from '../../sim/ai/types.ts';
import { createEnemy, type EnemyEntity, type PlayerEntity } from '../../sim/entities.ts';
import { openAir } from '../../sim/openAir.ts';
import { addEntity, removeEntity, type Zone } from '../../sim/zone.ts';

/** Whoever comes because of something one did at a find. Beaten, they leave what they had; outrun, they go home. */
export interface Fight { find: FindId; crew: Set<number>; foes: Set<number>; then: readonly FindEffect[]; after: string | null; /** Last time anybody was there to fight. */ heldAt: number; /** Winning it is what there was to do at the find. */ settles?: boolean }
export interface FindLife { fights: Fight[] }

/** One may step this far away, for this long. */
const HOLD_M = 55, PATIENCE_MS = 14_000;

export function sendFoes(zone: Zone, p: PlayerEntity, f: FindDef, e: Extract<FindEffect, { t: 'foes' }>): void {
  if (!zone.finds) return;
  const fight: Fight = { find: f.id, crew: new Set([p.id]), foes: new Set(), then: e.then ?? [], after: e.after ?? null, heldAt: zone.now }, from = zone.rng() * Math.PI * 2;
  // Whoever is in the same party and stands by has part in it.
  for (const o of zone.players.values()) if (o !== p && o.party && o.party === p.party && Math.hypot(o.move.x - f.x, o.move.z - f.z) < HOLD_M) fight.crew.add(o.id);
  // Against somebody alone they come one at a time: the others stand there and watch (runFights).
  const single = fight.crew.size === 1 && oneByOne(e.who.map((pick, k) => foeFor(f, pick, k))).length > 1;
  e.who.forEach((pick, k) => {
    const id = foeFor(f, pick, k), def = ENEMIES[id], a = from + (k - (e.who.length - 1) / 2) * 0.55, d = 11 + zone.rng() * 3, at = openAir(zone, f.x + Math.sin(a) * d, f.z + Math.cos(a) * d, def.radius);
    const foe = createEnemy(zone.nextId(), def, f.level, at.x, at.z, a + Math.PI, 0, null, zone.collision);
    foe.home.x = f.x; foe.home.z = f.z;
    for (const c of fight.crew) { addThreat(foe.threat, c, 1 + zone.rng()); foe.credit.add(c); }
    foe.ai.reactAt = k > 0 && single ? Infinity : zone.now + 500 + k * 250;
    requestState(foe, 'alert');
    addEntity(zone, foe);
    fight.foes.add(foe.id);
  });
  zone.finds.fights.push(fight);
}
export const isFighting = (zone: Zone, id: FindId): boolean => zone.finds?.fights.some((x) => x.find === id) ?? false;

/** Somebody has fallen. Returns the fights that are won by it. */
export function fallen(zone: Zone, e: EnemyEntity): Fight[] {
  const life = zone.finds, won: Fight[] = [];
  if (!life?.fights.length) return won;
  for (const x of life.fights) if (x.foes.delete(e.id) && x.foes.size === 0) won.push(x);
  if (won.length) life.fights = life.fights.filter((x) => !won.includes(x));
  return won;
}

/** Everybody has left or fallen: it is over, and can be begun again. */
export function runFights(zone: Zone): void {
  const life = zone.finds;
  if (!life?.fights.length || zone.tick % 10 !== 0) return;
  for (const x of life.fights) {
    const f = FINDS[x.find]!;
    if ([...x.crew].some((id) => { const p = zone.players.get(id); return p && p.state !== 'dead' && Math.hypot(p.move.x - f.x, p.move.z - f.z) < HOLD_M; })) x.heldAt = zone.now;
    // Gone some other way: put away with its cell, or by a developer.
    for (const id of x.foes) if (!zone.enemies.has(id)) x.foes.delete(id);
    // Whoever is still watching steps in when it is his turn, or when he has been hit.
    const up = [...x.foes].map((id) => zone.enemies.get(id)!), watch = up.filter((e) => e.ai.reactAt === Infinity);
    if (watch.length === up.length && watch[0]) watch[0].ai.reactAt = zone.now + 1500;
    for (const e of watch) if (e.hp < e.stats.maxHp) e.ai.reactAt = Math.min(e.ai.reactAt, zone.now);
  }
  const over = life.fights.filter((x) => x.foes.size === 0 || zone.now - x.heldAt > PATIENCE_MS);
  if (!over.length) return;
  for (const x of over) for (const id of x.foes) if (zone.enemies.get(id)?.state !== 'dead') removeEntity(zone, id);
  life.fights = life.fights.filter((x) => !over.includes(x));
}
