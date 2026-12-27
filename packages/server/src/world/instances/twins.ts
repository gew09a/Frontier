import { ENEMIES, forPlayers, resolveCollisions } from '@frontier/shared';
import { requestState, stopMoving } from '../../sim/ai/types.ts';
import { applyAura, removeAuras } from '../../sim/combat/auras.ts';
import { die } from '../../sim/combat/death.ts';
import { snapshotAttacker } from '../../sim/combat/rules.ts';
import { stopCasting } from '../../sim/combat/stopCasting.ts';
import { joinFight } from '../../sim/combat/threat.ts';
import type { EnemyEntity } from '../../sim/entities.ts';
import { emitAt, removeEntity } from '../../sim/zone.ts';
import type { BossRun } from './bosses.ts';
import { makeFoe } from './foes.ts';
import type { DungeonLife } from './life.ts';

/** Two who must fall together (TwinDef): whoever of them is beaten first is on his knees, not dead, and gets up again unless the other goes down in time. */
export interface TwinRun { id: number | null; /** Who is on his knees, and until when. */ knees: { id: number; until: number } | null }

const KNEELS = 'on_his_knees';
export const isTwin = (run: BossRun, e: EnemyEntity): boolean => run.twin.id === e.id;
const alive = (life: DungeonLife, id: number | null): EnemyEntity | null => { const e = id === null ? undefined : life.zone.enemies.get(id); return e && e.state !== 'dead' ? e : null; };
/** Both of them, as far as they still live. For everybody else: himself. */
export const pairOf = (life: DungeonLife, run: BossRun): EnemyEntity[] => [alive(life, run.entity), alive(life, run.twin.id)].filter((e): e is EnemyEntity => e !== null);
const other = (life: DungeonLife, run: BossRun, e: EnemyEntity): EnemyEntity | null => alive(life, e.id === run.twin.id ? run.entity : run.twin.id);
export const onKnees = (run: BossRun, e: EnemyEntity): boolean => run.twin.knees?.id === e.id;

export function placeTwin(life: DungeonLife, run: BossRun): void {
  const t = run.def.twin;
  if (!t || alive(life, run.twin.id)) return;
  const p = resolveCollisions(life.zone.collision, t.x, t.z, ENEMIES[t.enemy].radius);
  run.twin = { id: makeFoe(life, t.enemy, ENEMIES[t.enemy].level, p.x, p.z, t.yaw, 0, { of: run.def.id, twin: true }).id, knees: null };
}

/** One of them has been struck: the other one does not stand by. */
export function rouseTwin(life: DungeonLife, run: BossRun, e: EnemyEntity, playerId: number): void { const o = other(life, run, e); if (o && run.def.twin) joinFight(life.zone, o, playerId, 200); }

/** What both have left, together. */
export function shareLeft(life: DungeonLife, run: BossRun, e: EnemyEntity): number {
  if (!run.def.twin) return e.hp / e.stats.maxHp;
  const both = pairOf(life, run), left = (x: EnemyEntity): number => (onKnees(run, x) ? 0 : x.hp);
  // Whoever has died for good counts as nothing left.
  return both.reduce((s, x) => s + left(x), 0) / (both.reduce((s, x) => s + x.stats.maxHp, 0) * (2 / Math.max(1, both.length)));
}

/** His last blow would be the end of him. True: he goes down on his knees instead. */
export function kneel(life: DungeonLife, run: BossRun, e: EnemyEntity): boolean {
  const t = run.def.twin, o = t ? other(life, run, e) : null;
  if (!t || !o || run.twin.knees) return false;
  const { zone } = life;
  stopCasting(zone, e, 'interrupted');
  removeAuras(zone, e, (a) => a.def.harmful);
  e.hp = 1;
  applyAura(zone, e, KNEELS, snapshotAttacker(e), zone.now);
  stopMoving(e.ai);
  run.twin.knees = { id: e.id, until: zone.now + forPlayers(t.withinMs, run.fight.size) };
  if (t.falls) emitAt(zone, { e: 'say', id: o.id, text: t.falls }, o.move.x, o.move.z);
  life.version++;
  return true;
}

/** One of them is dead for good: so is the other, if he was down already. */
export function twinDied(life: DungeonLife, run: BossRun): void {
  const k = run.twin.knees;
  run.twin.knees = null;
  const e = k && alive(life, k.id);
  if (!e) return;
  removeAuras(life.zone, e, (a) => a.def.id === KNEELS);
  die(life.zone, e, null);
}

export function runTwins(life: DungeonLife, run: BossRun): void {
  const k = run.twin.knees, t = run.def.twin;
  if (!k || !t || life.zone.now < k.until) return;
  run.twin.knees = null;
  const e = alive(life, k.id);
  if (!e) return;
  removeAuras(life.zone, e, (a) => a.def.id === KNEELS);
  e.hp = Math.max(1, Math.round(e.stats.maxHp * t.share));
  e.ai.usefulAt = life.zone.now;
  if (t.rises) emitAt(life.zone, { e: 'say', id: e.id, text: t.rises }, e.move.x, e.move.z);
  requestState(e, 'alert');
  life.version++;
}

/** The fight is over and nobody has won it: both stand up and go home. */
export function calmTwins(life: DungeonLife, run: BossRun): void {
  if (!run.def.twin) return;
  run.twin.knees = null;
  for (const e of pairOf(life, run)) { removeAuras(life.zone, e, (a) => a.def.id === KNEELS); e.threat.entries.clear(); e.threat.target = null; if (e.state === 'combat') requestState(e, 'evade'); }
}
export function dropTwin(life: DungeonLife, run: BossRun): void { if (run.twin.id !== null) removeEntity(life.zone, run.twin.id); run.twin = { id: null, knees: null }; }
