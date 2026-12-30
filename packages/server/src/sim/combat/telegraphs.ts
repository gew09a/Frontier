import { cameDown } from '../../world/frontline/deep/blows.ts';
import { insideShape, isUnder, type EnemyAbilityDef, type TelegraphShape } from '@frontier/shared';
import { isAloft, round2, round3, type EnemyEntity, type Entity, type PlayerEntity } from '../entities.ts';
import { everySince } from '../trail.ts';
import { takeOut } from '../faults.ts';
import { emitAt, type Zone } from '../zone.ts';
import { applyEffects, payloadOf } from './effects.ts';
import type { Telegraph } from './model.ts';
import { behindDoor, heightOf, offLevel, snapshotAttacker } from './rules.ts';

/** Latency compensation is capped, so a terrible (or faked) ping cannot buy a free second. */
const MAX_COMPENSATION_MS = 150;
/** Scattered circles land within this distance of a player, but the first one always lands on one. */
const SCATTER_RADIUS = 6;

/** Draw the warnings for a cast that begins now. Shape, place and facing are final from here on. */
export function startTelegraphs(zone: Zone, src: EnemyEntity, def: EnemyAbilityDef, target: Entity, start: number, end: number): void {
  const t = def.telegraph;
  if (!t) return;
  const count = t.at === 'scatter' ? t.count ?? 1 : 1;
  const players = [...zone.players.values()].filter((p) => src.threat.entries.has(p.id) && p.state !== 'dead');
  const struck = zone.dungeon && count > 1 ? new Set<number>() : undefined;
  for (let i = 0; i < count; i++) {
    let x = src.move.x, z = src.move.z, y = heightOf(zone, src);
    if (t.at === 'target') { x = target.move.x; z = target.move.z; y = heightOf(zone, target); }
    else if (t.at === 'scatter') {
      // One under every fighter first, then around them: standing still is always wrong.
      const p = players[i % Math.max(1, players.length)] ?? target;
      const a = zone.rng() * Math.PI * 2, d = i < Math.max(1, players.length) ? 0 : 2 + zone.rng() * (SCATTER_RADIUS - 2);
      const b = (isUnder(p.move.x) ? zone.collision.deep : undefined) ?? zone.def.bounds; y = heightOf(zone, p);
      x = Math.max(b.minX, Math.min(b.maxX, p.move.x + Math.sin(a) * d));
      z = Math.max(b.minZ, Math.min(b.maxZ, p.move.z + Math.cos(a) * d));
    }
    const delay = i * (t.staggerMs ?? 0);
    const tele: Telegraph = {
      id: zone.nextId(), by: snapshotAttacker(src), payload: payloadOf(def), abil: def.id, shape: t.shape,
      x, z, ...(y === undefined ? {} : { y }), yaw: src.move.yaw, start: start + delay, end: end + delay, committed: false, judged: new Set(), ...(struck ? { struck } : {}),
    };
    zone.telegraphs.push(tele);
    emitAt(zone, {
      e: 'tele', id: tele.id, src: src.id, abil: def.id, shape: t.shape, x: round3(x), z: round3(z), yaw: round3(tele.yaw), start: round2(tele.start), end: round2(tele.end),
    }, x, z);
  }
}

/** A warning without a caster: it belongs to a place, and nothing calls it off. */
export function warnAt(zone: Zone, by: EnemyEntity, def: EnemyAbilityDef, x: number, z: number, yaw = 0): void {
  if (!def.telegraph) return;
  const { shape } = def.telegraph, t: Telegraph = {
    id: zone.nextId(), by: snapshotAttacker(by), payload: payloadOf(def), abil: def.id, shape, x, z, ...(zone.collision.floors ? { y: zone.collision.height(x, z) } : {}), yaw, start: zone.now, end: zone.now + def.castMs, committed: true, judged: new Set(),
  };
  zone.telegraphs.push(t);
  emitAt(zone, { e: 'tele', id: t.id, src: by.id, abil: def.id, shape, x: round3(x), z: round3(z), yaw: round3(yaw), start: round2(t.start), end: round2(t.end) }, x, z);
}

/** The cast finished: from now on its warnings land even if the caster is stunned. */
export function commitTelegraphs(zone: Zone, src: EnemyEntity): void {
  for (const t of zone.telegraphs) if (t.by.id === src.id && !t.committed) { t.committed = true; t.by = snapshotAttacker(src); }
}

/** Call off warnings of an interrupted cast, or (`all`) every one of a caster that died or reset. */
export function cancelTelegraphs(zone: Zone, src: number, all: boolean): void {
  if (zone.telegraphs.length === 0) return;
  zone.telegraphs = zone.telegraphs.filter((t) => {
    // Already past its end: the blow has fallen, only the latency-compensated verdict is open.
    if (t.by.id !== src || (t.committed && (!all || t.end <= zone.now))) return true;
    emitAt(zone, { e: 'teleStop', id: t.id }, t.x, t.z);
    return false;
  });
}

/**
 * Fair dodges. A player sees `end` on their own screen and their last commands before it reach us
 * one trip later, so each player is judged at `end + one way`, by where those commands put them.
 * Anyone who was outside at any point from then on has dodged, and the player's body counts as a
 * point, so what looked like a clean escape is one.
 */
export function runTelegraphs(zone: Zone): void {
  if (zone.telegraphs.length === 0) return;
  for (const t of [...zone.telegraphs]) {
    if (!t.committed || t.end > zone.now) continue;
    for (const p of zone.players.values()) {
      const dueAt = t.end + Math.min(p.oneWayMs, MAX_COMPENSATION_MS);
      if (dueAt > zone.now || t.judged.has(p.id)) continue;
      t.judged.add(p.id);
      if (t.struck?.has(p.id)) continue;
      try { if (p.state !== 'dead' && !isAloft(p) && offLevel(zone, p, t.y) <= upTo(t.shape) && wasCaught(t, p, dueAt) && !behindDoor(zone, t.x, t.z, p)) { t.struck?.add(p.id); t.caught = true; applyEffects(zone, t.by, t.payload, p); } } catch (err) { takeOut(zone, p, `${t.abil} landing`, err); }
    }
  }
  zone.telegraphs = zone.telegraphs.filter((t) => {
    if (!t.committed || t.end + MAX_COMPENSATION_MS > zone.now) return true;
    cameDown(zone, t, t.caught === true); return false;
  });
}

/** How far above and below its middle a warning strikes, in water: as far as it does to the side, but not along a whole line. */
const upTo = (s: TelegraphShape): number => (s.k === 'line' ? s.width : 'r' in s ? Math.min(s.r, 5) : 5);

function wasCaught(t: Telegraph, p: PlayerEntity, since: number): boolean {
  const inside = (x: number, z: number): boolean => insideShape(t.shape, t.x, t.z, t.yaw, x, z);
  return inside(p.move.x, p.move.z) && everySince(p.trail, since, inside);
}
