import { LEVEL_M, forPlayers, hazardPose, hazardTouches, insideShape, pathOf, startDash, trapNow, trueDx, xFor, type HazardDef, type HazardPath, type HazardPose, type HazardRun, type TrapDef } from '@frontier/shared';
import { applyAura } from '../../sim/combat/auras.ts';
import { damage } from '../../sim/combat/damage.ts';
import { nobody, type Attacker } from '../../sim/combat/model.ts';
import { snapshotAttacker } from '../../sim/combat/rules.ts';
import { round2, type EnemyEntity, type PlayerEntity } from '../../sim/entities.ts';
import { emitAt } from '../../sim/zone.ts';
import type { BossRun } from './bosses.ts';
import type { DungeonLife } from './life.ts';

/** What moves across a room, and what goes off by the clock. */
export interface LiveHazard extends HazardPath { id: number; def: HazardDef; /** The mark it comes from. */ from: string; by: Attacker; run: BossRun; /** Player → last time it got them. */ hit: Map<number, number> }

/** An arm that comes round again may hit again; a wave has one try at everybody. */
const AGAIN_MS = 900;
/** Seen a trip late, judged a trip late. Capped, as for telegraphs. */
const MAX_COMPENSATION_MS = 150;
/** This far off the floor is over it. */
const JUMPED_M = 0.25;

export function startHazards(life: DungeonLife, run: BossRun, e: EnemyEntity, runs: readonly HazardRun[]): void {
  const { zone } = life;
  for (const r of runs) {
    const def = life.def.hazards.find((h) => h.id === r.hazard)!, at = zone.now + (r.delayMs ?? 0), start = at + r.warnMs, end = start + forPlayers(r.seconds, run.fight.size) * 1000;
    const h: LiveHazard = { id: zone.nextId(), def, from: r.at, by: { ...snapshotAttacker(e), crit: 0 }, run, hit: new Map(), ...pathOf(r, life.def.marks), start, end };
    life.hazards.push(h);
    emitAt(zone, { e: 'haz', id: h.id, hazard: def.id, x: h.x, z: h.z, yaw: h.yaw, x2: h.x2, z2: h.z2, yaw2: h.yaw2, at: round2(at), start: round2(start), end: round2(end) }, h.x, h.z);
  }
}

const stop = (life: DungeonLife, which: (h: LiveHazard) => boolean): void => {
  for (const h of life.hazards) if (which(h)) emitAt(life.zone, { e: 'hazStop', id: h.id }, h.x, h.z);
  life.hazards = life.hazards.filter((h) => !which(h));
};
export const dropHazards = (life: DungeonLife, run: BossRun): void => stop(life, (h) => h.run === run);
export const quell = (life: DungeonLife, marks: readonly string[]): void => stop(life, (h) => marks.includes(h.from));

const pose: HazardPose = { x: 0, z: 0, yaw: 0, r: 0 };

export function runHazards(life: DungeonLife): void {
  const { zone } = life;
  if (life.hazards.length > 0) {
    for (const h of life.hazards) for (const p of zone.players.values()) {
      if (p.state === 'dead') continue;
      const at = zone.now - Math.min(p.oneWayMs, MAX_COMPENSATION_MS);
      if (at < h.start || at > h.end) continue;
      const last = h.hit.get(p.id);
      if (last !== undefined && (h.def.shape.k !== 'arm' || zone.now - last < AGAIN_MS)) continue;
      if (h.def.jump && p.move.y - zone.collision.height(p.move.x, p.move.z) > JUMPED_M) continue;
      const px = xFor(h.x, p.move.x); if (zone.collision.floors && Math.abs(p.move.y - zone.collision.height(px, p.move.z)) > LEVEL_M) continue;
      if (!hazardTouches(h.def, hazardPose(h.def, h, at, pose), px, p.move.z)) continue;
      h.hit.set(p.id, zone.now);
      strike(life, h, p);
    }
    if (life.hazards.some((h) => h.end + MAX_COMPENSATION_MS < zone.now)) life.hazards = life.hazards.filter((h) => h.end + MAX_COMPENSATION_MS >= zone.now);
  }
  for (const t of life.def.traps) if (!(t.until && life.done.has(t.until))) runTrap(life, t);
}

function strike(life: DungeonLife, h: LiveHazard, p: PlayerEntity): void {
  const { zone } = life, { def } = h;
  damage(zone, h.by, p, { base: life.cost(p, def.hurt, h.run.fight.size, h.run.fight.without), coeff: 0, sure: true, school: def.school, abil: `h_${def.id}`, kind: 'direct' });
  if (p.state as string === 'dead' || p.mods.taken <= 0 || p.god) return;
  if (def.aura) applyAura(zone, p, def.aura, h.by, zone.now);
  if (!def.shove || p.move.dashT > 0) return;
  startDash(p.move, Math.sin(pose.yaw), Math.cos(pose.yaw), def.shove, 0.3, 2.4);
  emitAt(zone, { e: 'dash', id: p.id }, p.move.x, p.move.z);
}

const caught = new WeakMap<PlayerEntity, Map<string, number>>();

function runTrap(life: DungeonLife, t: TrapDef): void {
  const { zone } = life, since = zone.now - life.startedAt;
  for (const p of zone.players.values()) {
    if (p.state === 'dead' || Math.abs(trueDx(p.move.x, t.x)) > 12 || Math.abs(p.move.z - t.z) > 12) continue;
    const seen = since - Math.min(p.oneWayMs, MAX_COMPENSATION_MS);
    if (!trapNow(life.def, t, life, seen + life.startedAt).on || !insideShape(t.shape, t.x, t.z, t.yaw, p.move.x, p.move.z, 0.1) || (zone.collision.floors && Math.abs(p.move.y - zone.collision.height(t.x, t.z)) > LEVEL_M)) continue;
    const round = Math.floor((seen - t.offsetMs) / t.everyMs), mine = caught.get(p) ?? new Map<string, number>();
    if (mine.get(t.id) === round) continue;
    mine.set(t.id, round);
    caught.set(p, mine);
    damage(zone, nobody(p.level), p, { base: life.cost(p, t.hurt), coeff: 0, sure: true, school: t.kind === 'flame' ? 'fire' : t.kind === 'jet' ? 'frost' : 'physical', abil: `t_${t.kind}`, kind: 'direct' });
  }
}
