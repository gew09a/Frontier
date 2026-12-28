import { ENEMIES, removeThreat, forPlayers, groundFor, onSheet, placed, sheetOf, trueX, type BossDef, type BossState } from '@frontier/shared';
import { steerToward } from '../../sim/ai/steering.ts';
import { stopMoving } from '../../sim/ai/types.ts';
import { applyAura } from '../../sim/combat/auras.ts';
import { snapshotAttacker } from '../../sim/combat/rules.ts';
import type { EnemyEntity, PlayerEntity } from '../../sim/entities.ts';
import { teleportPlayer } from '../../sim/teleport.ts';
import { emitAt, girth, removeEntity } from '../../sim/zone.ts';
import { makeFoe } from './foes.ts';
import { dropHazards } from './hazards.ts';
import type { DungeonLife } from './life.ts';
import { calmLifts } from './lifts.ts';
import { happen, perform, turnFloor } from './script.ts';
import { COMPANY_M, beginFight, noFight, type Fight } from './share.ts';
import { letGo, runCarry, type Carry } from './carry.ts';
import { calmTwins, onKnees, placeTwin, runTwins, pairOf, shareLeft, type TwinRun } from './twins.ts';
import { calmWaters } from './waters.ts';

/** Phases, seals, patience: a boss is an ordinary enemy with a script in its hand. */
export interface BossRun {
  def: BossDef;
  fight: Fight;
  state: BossState;
  entity: number | null;
  /** Counts its fights. Whatever a fight has set in motion looks at this. */
  attempt: number;
  phase: number;
  /** When each of the phase's patterns comes again. */
  again: number[];
  adds: Set<number>;
  arena: ReadonlySet<string>;
  startedAt: number;
  /** Gates that are held shut for the fight; null until it is sealed. And how each of them is to stand when it is over: as it stood, or as somebody has asked for in the meantime. */
  sealed: string[] | null; wanted: Map<string, boolean>;
  enraged: boolean;
  going: { x: number; z: number; yaw: number | null; until: number } | null;
  twin: TwinRun;
  carry: Carry | null;
  /** Has been seen charging; judged when it comes to a stand. */
  charging: boolean;
}

/** Everybody is waited for this long before the doors shut. */
const SEAL_AFTER_MS = 5000;

export function createBosses(life: DungeonLife): void {
  for (const def of life.def.bosses) {
    const run: BossRun = { def, fight: noFight(), state: 'up', entity: null, attempt: 0, phase: 0, again: [], adds: new Set(), arena: new Set(def.arena ?? [def.room]), startedAt: 0, sealed: null, wanted: new Map(), enraged: false, going: null, twin: { id: null, knees: null }, carry: null, charging: false };
    life.bosses.set(def.id, run);
    if (!def.waits) placeBoss(life, run);
  }
}

export function placeBoss(life: DungeonLife, run: BossRun): void {
  if (run.entity !== null || run.state === 'down') return;
  const { def } = run;
  run.entity = makeFoe(life, def.enemy, ENEMIES[def.enemy].level, def.x, def.z, def.yaw, 0, { boss: def.id }).id;
  placeTwin(life, run);
}

export const entityOf = (life: DungeonLife, run: BossRun): EnemyEntity | null => { const e = run.entity === null ? undefined : life.zone.enemies.get(run.entity); return e && e.state !== 'dead' ? e : null; };
/** Everybody alive whom it has a quarrel with. */
export const fighters = (life: DungeonLife, run: BossRun): PlayerEntity[] => { const e = entityOf(life, run); return e ? [...e.threat.entries.keys()].map((id) => life.zone.players.get(id)).filter((p): p is PlayerEntity => !!p && p.state !== 'dead') : []; };

export function startBoss(life: DungeonLife, run: BossRun): void {
  if (run.state !== 'up') return;
  run.state = 'fight';
  run.attempt++;
  run.phase = -1;
  run.startedAt = life.zone.now;
  run.enraged = false;
  run.charging = false;
  const e = entityOf(life, run);
  if (e) beginFight(life, run.fight, e.home, run.arena, pairOf(life, run));
  life.version++;
  happen(life, `boss:${run.def.id}:start`, run);
}

/** What turned in a fight comes to rest with it. */
const stillFloors = (life: DungeonLife): void => { for (const [id, w] of Object.entries(life.turning)) if (w.to !== 0) turnFloor(life, id, 0, 1.5); };

/** The fight is over, one way or the other: nothing of it goes on. */
function clear(life: DungeonLife, run: BossRun): void {
  const { zone } = life;
  run.attempt++;
  letGo(life, run, entityOf(life, run));
  stillFloors(life);
  life.loads.clear();
  run.going = null;
  run.again = [];
  for (const id of run.adds) removeEntity(zone, id);
  run.adds.clear();
  dropHazards(life, run);
  calmWaters(life, run);
  calmLifts(life, run);
  const held = run.sealed ?? []; run.sealed = null; for (const g of held) life.setGate(g, run.wanted.get(g) ?? true);
  life.version++;
}

export function resetBoss(life: DungeonLife, run: BossRun): void {
  if (run.state !== 'fight') return;
  run.state = 'up';
  clear(life, run);
  calmTwins(life, run);
  const e = entityOf(life, run);
  if (e) e.def = ENEMIES[run.def.enemy];
  happen(life, `boss:${run.def.id}:reset`, run);
}

export function bossDown(life: DungeonLife, run: BossRun): void {
  if (run.state === 'down') return;
  run.state = 'down';
  clear(life, run);
  if (run.def.last) life.endedAt = life.zone.now;
  happen(life, `boss:${run.def.id}:down`, run);
}

/** He is not beaten, and does not want to any more. Everything that waits for his fall has been waiting for this. */
export function makePeace(life: DungeonLife, id: string): void {
  const run = life.bosses.get(id); if (!run || run.state === 'down') return;
  const all = pairOf(life, run); run.state = 'down'; clear(life, run); for (const e of all) atPeace(life, e);
  if (run.def.last) life.endedAt = life.zone.now;
  happen(life, `boss:${id}:peace`, run); happen(life, `boss:${id}:down`, run);
}
/** Whoever he was fighting has got away, and whoever comes has nothing to fear. */
export function atPeace(life: DungeonLife, e: EnemyEntity): void { e.friend = e.mild = true; for (const id of [...e.threat.entries.keys()]) removeThreat(e.threat, id); }

/** He has had enough, and takes along what he has. */
export function bossAway(life: DungeonLife, run: BossRun): void {
  if (run.state === 'down') return;
  const gone = pairOf(life, run);
  run.state = 'down'; clear(life, run);
  for (const e of gone) removeEntity(life.zone, e.id);
  run.entity = null;
  happen(life, `boss:${run.def.id}:away`, run);
}

export function runBosses(life: DungeonLife): void {
  for (const run of life.bosses.values()) {
    if (run.state !== 'fight') continue;
    const e = entityOf(life, run);
    if (e) { fight(life, run, e); if (run.def.twin) runTwins(life, run); if (run.def.carries) runCarry(life, run, e); }
  }
}

function fight(life: DungeonLife, run: BossRun, e: EnemyEntity): void {
  const { zone } = life, { def } = run, { now } = zone;
  if (run.sealed === null) seal(life, run);
  // Behind shut doors nobody gives up and nurses his wounds, however well somebody hides.
  else if (def.seals?.length && fighters(life, run).some((p) => life.within(e, p))) for (const x of pairOf(life, run)) x.ai.usefulAt = now;
  letIn(life, run, e);
  // Whoever hits hard may skip a chapter. The last one that counts is the one that is played.
  const share = shareLeft(life, run, e);
  let phase = Math.max(0, run.phase);
  while (phase + 1 < def.phases.length && share <= def.phases[phase + 1]!.below) phase++;
  if (phase !== run.phase) {
    run.phase = phase;
    const p = def.phases[phase]!;
    if (p.abilities || p.gapMs) e.def = { ...ENEMIES[def.enemy], ...(p.abilities ? { abilities: [...p.abilities] } : {}), ...(p.gapMs ? { abilityGapMs: p.gapMs } : {}) };
    run.again = (p.every ?? []).map((x) => now + x.first);
    if (p.enter) perform(life, p.enter, run);
  }
  def.phases[run.phase]!.every?.forEach((x, i) => {
    // Never two things of this size on top of each other: he finishes what he is about.
    if (now < run.again[i]! || run.going !== null) return;
    run.again[i] = now + forPlayers(x.ms, run.fight.size);
    perform(life, x.do, run);
  });
  if (!run.enraged && now - run.startedAt > forPlayers(def.enrageMs, run.fight.size)) {
    run.enraged = true;
    applyAura(zone, e, 'overdue', snapshotAttacker(e), now);
  }
  if (def.crash) crash(life, run, e, def.crash);
}

/** He has run into something hard. */
function crash(life: DungeonLife, run: BossRun, e: EnemyEntity, c: NonNullable<BossDef['crash']>): void {
  if (e.casting?.def.id === c.abil) { run.charging = true; return; }
  if (!run.charging || e.move.dashT > 0) return;
  run.charging = false;
  if (!c.at.some((m) => { const at = life.def.marks[m]!; return Math.hypot(at.x - e.move.x, at.z - e.move.z) - e.radius < c.within; })) return;
  applyAura(life.zone, e, c.aura, snapshotAttacker(e), life.zone.now);
  if (c.say) emitAt(life.zone, { e: 'say', id: e.id, text: c.say }, e.move.x, e.move.z);
}

export const isInside = (run: BossRun, life: DungeonLife, who: PlayerEntity | EnemyEntity): boolean => run.arena.has(groundFor(life.def).roomAt(who.move.x, who.move.z)?.id ?? '');

/** The doors shut when everybody is in the room, the host included. Whoever dawdles is brought in. */
function seal(life: DungeonLife, run: BossRun): void {
  const { zone } = life, gates = run.def.seals ?? [];
  const e = entityOf(life, run)!, fight = fighters(life, run), out = [...zone.players.values()].filter((p) => p.state !== 'dead' && !isInside(run, life, p) && (fight.includes(p) || Math.hypot(p.move.x - e.home.x, p.move.z - e.home.z) < COMPANY_M));
  if (out.length > 0 && zone.now - run.startedAt < SEAL_AFTER_MS) return;
  for (const p of out) bringIn(life, run, p, e);
  // He has run out after somebody: with them back inside he turns round.
  if (!isInside(run, life, e)) return;
  run.wanted = new Map(gates.map((g) => [g, life.open.has(g)])); run.sealed = [...gates];
  for (const g of run.sealed) life.setGate(g, false);
}
/** Just inside the nearest of the doors. */
function bringIn(life: DungeonLife, run: BossRun, p: PlayerEntity, e: EnemyEntity): void {
  const { zone, def } = life, ground = groundFor(def), px = trueX(p.move.x), sheet = sheetOf(e.home.x), hx = trueX(e.home.x);
  const g = (run.def.seals ?? []).map((id) => def.gates.find((x) => x.id === id)!).sort((a, b) => Math.hypot(a.x - px, a.z - p.move.z) - Math.hypot(b.x - px, b.z - p.move.z))[0], fx = g?.x ?? px, fz = g?.z ?? p.move.z, dx = hx - fx, dz = e.home.z - fz, d = Math.hypot(dx, dz) || 1;
  let at = { x: e.home.x, z: e.home.z };
  for (let s = 2; s < d; s += 1) { const x = onSheet(fx + (dx / d) * s, sheet), z = fz + (dz / d) * s; if (run.arena.has(ground.roomAt(x, z)?.id ?? '') && life.free(x, z)) { at = { x: x + (dx / d) * 1.2, z: z + (dz / d) * 1.2 }; break; } }
  teleportPlayer(zone, p, at.x, at.z, Math.atan2(dx, dz));
}
/** A rule or a lift wants a gate open or shut. While a fight holds it, it only leaves word. */
export function askGate(life: DungeonLife, id: string, open: boolean): void {
  for (const run of life.bosses.values()) if (run.sealed?.includes(id)) { run.wanted.set(id, open); return; }
  life.setGate(id, open);
}
/** So near to a shut door, for so long, from outside. */
const KNOCKS_M = 1.9, KNOCKS_MS = 700;
const knocks = new WeakMap<PlayerEntity, number>();
/** A door that has shut on a fight lets nobody out, but whoever comes too late, or back from the dead, need not watch it from outside. */
function letIn(life: DungeonLife, run: BossRun, e: EnemyEntity): void {
  const { zone, def } = life; if (!run.sealed?.length || !zone.sleeps || zone.tick % 4 !== 0) return;
  for (const p of zone.players.values()) {
    const at = p.state !== 'dead' && !isInside(run, life, p) && run.sealed.some((id) => { const g = def.gates.find((q) => q.id === id)!; return Math.hypot(g.x - trueX(p.move.x), g.z - p.move.z) < g.w / 2 + KNOCKS_M && Math.abs(p.move.y - zone.collision.height(placed(def, g), g.z)) < g.h; });
    if (!at) { knocks.delete(p); continue; }
    const since = knocks.get(p); if (since === undefined) { knocks.set(p, zone.now); continue; }
    if (zone.now - since >= KNOCKS_MS) { knocks.delete(p); bringIn(life, run, p, e); }
  }
}

/** While the script moves him he neither strikes nor picks targets. True: this tick is taken care of. */
export function commandBoss(life: DungeonLife, e: EnemyEntity): boolean {
  const run = life.bosses.get(e.post!.boss ?? (e.post!.twin ? e.post!.of! : ''));
  if (!run) return false;
  const { going } = run, { zone } = life;
  if (onKnees(run, e)) { stopMoving(e.ai); e.ai.usefulAt = zone.now; return true; }
  if (!going || !e.post!.boss) return false;
  if (run.state !== 'fight' || zone.now >= going.until || !fighters(life, run).some((p) => life.within(e, p))) { run.going = null; e.ai.usefulAt = zone.now; return false; }
  const { ai, move } = e, d = Math.hypot(going.x - move.x, going.z - move.z);
  ai.usefulAt = zone.now;
  ai.bestDist = Infinity;
  if (e.casting) return true;
  if (d < 0.5) { stopMoving(ai); if (going.yaw !== null) ai.lookYaw = going.yaw; return true; }
  const to = life.way(e, going.x, going.z) ?? going, dir = steerToward(zone.collision, move.x, move.z, to.x, to.z, girth(zone, e), ai.side);
  ai.side = dir.side; ai.wishX = dir.x; ai.wishZ = dir.z; ai.wishPace = 1.5;
  ai.lookYaw = Math.atan2(dir.x, dir.z);
  return true;
}
