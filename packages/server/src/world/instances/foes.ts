import { ENEMIES, clampPlayers, trueDx, removeThreat, dungeonScale, enemyStats, groundFor, membersFor, postOf, resolveCollisions, type Doing, type EnemyId, type PackDef } from '@frontier/shared';
import { stopMoving, requestState } from '../../sim/ai/types.ts';
import { removeAuras } from '../../sim/combat/auras.ts';
import { endField } from '../../sim/combat/fields.ts';
import { canSee } from '../../sim/combat/rules.ts';
import { joinFight } from '../../sim/combat/threat.ts';
import { createEnemy, type EnemyEntity, type PlayerEntity } from '../../sim/entities.ts';
import { addEntity, removeEntity } from '../../sim/zone.ts';
import { atPeace, bossDown, resetBoss, startBoss, type BossRun } from './bosses.ts';
import { startCall } from './calls.ts';
import type { DungeonLife } from './life.ts';
import { WIDE_AWAKE, type Heed } from './pulse.ts';
import { roundOf, type Walk } from './rounds.ts';
import { forceCast, happen } from './script.ts';
import { beginFight, fightOf, noFight, type Fight } from './share.ts';
import { pairOf, rouseTwin, twinDied } from './twins.ts';
import { ENEMY_ABILITIES } from '@frontier/shared';

/** Packs and adds, and how strong all of them are for so many players. */
export interface PackRun { def: PackDef; fight: Fight; alive: Set<number>; /** Somebody has laid hands on it: its members no longer come and go with the number of players. */ touched: boolean; /** Measured for. */ size: number;
  /** Which of those who are there for so many each of them is, and what he is at when it is not what the others are at. */ places: Map<number, number>; does: Map<number, Doing>;
  heed: Heed; /** On its round; sent somewhere, and then on with that. */ walk: Walk | null; errand: Walk | null; /** Going, or standing for a while where it stands. */ walking: boolean; stands: Walk | null;
  /** Has called for help in this fight; has been called. */ called: boolean; come: boolean;
  /** Runs after him (whoIs). */ follows: string | null; /** Somebody walks beside its last one, who makes room for him. */ room: boolean; /** So far over the floor. */ up: number }

/** Brings an enemy into line with the number of players, at the same share of health. */
export function measure(life: DungeonLife, e: EnemyEntity, size = life.size): void {
  const without = fightOf(life, e)?.without ?? 0, k = dungeonScale(size, e.def.rank, without), { mild } = life.def, i = clampPlayers(size) - 1, s = enemyStats(e.def, e.level), share = e.hp / e.stats.maxHp;
  e.stats = { ...s, maxHp: Math.round(s.maxHp * k.health * (mild?.health[i] ?? 1)), power: s.power * k.power * (mild?.power[i] ?? 1) };
  e.hp = share * e.stats.maxHp;
  e.measuredFor = size;
  e.without = without;
}

export function makeFoe(life: DungeonLife, id: EnemyId, level: number, x: number, z: number, yaw: number, roam: number, post: NonNullable<EnemyEntity['post']>, size = life.size): EnemyEntity {
  const { zone } = life, def = ENEMIES[id], p = resolveCollisions(zone.collision, x, z, def.radius), e = createEnemy(zone.nextId(), def, level, p.x, p.z, yaw, roam, null, zone.collision);
  e.post = post;
  measure(life, e, size);
  addEntity(zone, e);
  return e;
}

export function placePacks(life: DungeonLife): void { for (const p of life.def.packs) if (!p.waits) placePack(life, p); }

export function placePack(life: DungeonLife, def: PackDef): void {
  if (life.packs.has(def.id) || life.gone.has(def.id)) return;
  const run: PackRun = { def, fight: noFight(), alive: new Set(), touched: false, size: 0, places: new Map(), does: new Map(), heed: WIDE_AWAKE, walk: roundOf(life, def), errand: null, walking: false, stands: null, called: false, come: false, follows: null, room: false, up: def.up ?? 0 };
  life.packs.set(def.id, run);
  man(life, run);
}
export function dropPack(life: DungeonLife, id: string, unseen = false): void {
  if (life.gone.has(id)) return; const { zone } = life, run = life.packs.get(id);
  if (unseen && run) for (const k of run.alive) { const e = zone.enemies.get(k); if (e) for (const p of zone.players.values()) if (Math.hypot(trueDx(e.move.x, p.move.x), p.move.z - e.move.z) < SEEN_M && canSee(zone, e, p)) return; }
  life.gone.add(id); if (run) for (const e of run.alive) removeEntity(zone, e); life.packs.delete(id); happen(life, `gone:${id}`);
}
/** From so far off nobody notices that somebody is not there any more. */
const SEEN_M = 70;
/** Nobody in the place is anybody's enemy any more. */
export function makeTruce(life: DungeonLife): void {
  life.truce = true; for (const run of life.packs.values()) for (const id of run.alive) { const e = life.zone.enemies.get(id); if (e && e.state !== 'dead') atPeace(life, e); }
  for (const b of life.bosses.values()) if (!b.def.last && b.state !== 'fight') { const e = b.entity === null ? undefined : life.zone.enemies.get(b.entity); if (e) e.mild = true; }
}

/** Everybody who should be in it for this many players, and nobody else. */
function man(life: DungeonLife, run: PackRun): void {
  const { def } = run, { zone } = life;
  for (const id of run.alive) removeEntity(zone, id);
  run.alive.clear(); run.places.clear(); run.does.clear(); run.errand = null; if (run.walk) run.walk.begun = false;
  run.size = life.size;
  const path = def.path?.map(([x, z]) => ({ x, z }));
  membersFor(def, life.size).forEach((m, i, all) => {
    const { x, z, yaw, aside } = postOf(def, i, all);
    const e = makeFoe(life, m.enemy, m.level ?? ENEMIES[m.enemy].level, x, z, m.yaw ?? yaw, path || run.walk ? 0 : def.roam ?? 0, { pack: def.id });
    if (def.friend || life.truce) atPeace(life, e);
    run.places.set(e.id, i); if (m.doing) run.does.set(e.id, m.doing);
    if (path) e.march = { path, next: 1, aside, arrived: false, siege: `pack:${def.id}`, patrol: true, gate: 0, yard: null, prowlAt: 0 };
    run.alive.add(e.id);
  });
}

/** Somebody has come or gone. Whoever is fighting keeps the strength the fight began with. Whoever nobody sees (dev/desk.ts) does not count. `without`: on the way out of the game, and still standing there. */
export function remeasure(life: DungeonLife, without?: PlayerEntity): void {
  const { zone } = life, inside = [...zone.players.values()].filter((p) => p !== without && !p.own?.unseen).length, n = clampPlayers(inside);
  if (n === life.size || inside === 0) return;
  life.size = n;
  life.version++;
  catchUp(life);
}

/** Those who were busy, or watched, when the number changed. Now and then. */
export function catchUp(life: DungeonLife): void {
  const { zone } = life, ground = groundFor(life.def), watched = new Set([...zone.players.values()].map((p) => ground.roomAt(p.move.x, p.move.z)?.id));
  for (const run of life.packs.values()) {
    if (run.touched || run.size === life.size || watched.has(run.def.room)) continue;
    // Nobody pops up, or out, before anybody's eyes.
    if (run.def.members.some((m) => ((m.from ?? 1) <= run.size) !== ((m.from ?? 1) <= life.size))) man(life, run); else run.size = life.size;
  }
  for (const e of zone.enemies.values()) if (e.post && e.state === 'idle' && e.threat.entries.size === 0 && e.measuredFor !== life.size) measure(life, e);
}

/** One of them has been noticed, or has noticed somebody. */
export function pullPack(life: DungeonLife, e: EnemyEntity, playerId: number): void {
  if (e.post?.boss || e.post?.twin) { const run = life.bosses.get(e.post.boss ?? e.post.of!)!; startBoss(life, run); rouseTwin(life, run, e, playerId); return; }
  const run = e.post?.pack ? life.packs.get(e.post.pack) : undefined;
  if (!run) return;
  run.touched = true;
  const { enemies } = life.zone, living = (r: PackRun): EnemyEntity[] => [...r.alive].map((i) => enemies.get(i)).filter((x): x is EnemyEntity => !!x && x.state !== 'dead'), going = (r: PackRun): boolean => r.fight.size > 0 && living(r).some((x) => x !== e && x.threat.entries.size > 0);
  // One of them who had lost interest, in the middle of it: that is no new fight.
  if (going(run)) measure(life, e, run.fight.size);
  for (const r of [run, ...(run.def.linked ?? []).map((l) => life.packs.get(l))]) if (r && !going(r)) beginFight(life, r.fight, e.move, null, living(r));
  for (const r of [run, ...(run.def.linked ?? []).map((l) => life.packs.get(l))]) if (r) startCall(life, r, playerId);
  let n = 0;
  for (const id of [run, ...(run.def.linked ?? []).map((l) => life.packs.get(l))].flatMap((r) => { if (!r) return []; r.touched = true; return [...r.alive]; })) {
    const mate = life.zone.enemies.get(id);
    if (mate && mate !== e) joinFight(life.zone, mate, playerId, 150 * ++n);
  }
}

export function someoneDied(life: DungeonLife, e: EnemyEntity, earners: readonly PlayerEntity[]): void {
  void earners;
  const { post } = e;
  if (!post) return;
  if (post.boss || post.twin) {
    const run = life.bosses.get(post.boss ?? post.of!)!;
    if (run.def.twin) { twinDied(life, run); if (pairOf(life, run).length > 0) return; }
    life.before = run.fight.work; bossDown(life, run);
    return;
  }
  if (post.pack) {
    const run = life.packs.get(post.pack);
    if (run?.alive.delete(e.id) && run.alive.size === 0) { life.before = run.fight.work; happen(life, `pack:${post.pack}:down`); }
    return;
  }
  const boss = post.of ? life.bosses.get(post.of) : undefined;
  if (!boss?.adds.delete(e.id)) return;
  if (![...boss.adds].some((id) => life.zone.enemies.get(id)?.def.id === e.def.id)) happen(life, `adds:${e.def.id}:down`, boss);
}

/**
 * He is back at the checkpoint, and out of whatever killed him. What he has left bleeding or burning goes out with him: it would
 * put him on the list of a boss who finishes a long spell first, and who then runs after him against a door that is shut.
 */
export function forgetFallen(life: DungeonLife, p: PlayerEntity): void {
  const { zone } = life;
  for (const e of zone.enemies.values()) if (e.state !== 'dead') { removeAuras(zone, e, (a) => a.by.owner === p.id); removeThreat(e.threat, p.id); }
  for (const f of zone.fields.filter((q) => q.by.owner === p.id)) endField(zone, f, false);
}

export function someoneGaveUp(life: DungeonLife, e: EnemyEntity): void {
  if (e.post?.boss || e.post?.twin) resetBoss(life, life.bosses.get(e.post.boss ?? e.post.of!)!);
}

/** Adds: there at once, and angry at everybody who is fighting. */
export function callUp(life: DungeonLife, by: BossRun, boss: EnemyEntity, enemy: EnemyId, count: number, marks: readonly string[], idle: boolean): void {
  const { zone } = life, level = Math.max(1, ENEMIES[enemy].level + boss.level - boss.def.level);
  for (let i = 0; i < count; i++) {
    const m = life.def.marks[marks[i % marks.length]!]!, off = Math.floor(i / marks.length) * 1.4;
    const e = makeFoe(life, enemy, level, m.x + off, m.z + off * 0.5, m.yaw ?? Math.atan2(boss.move.x - m.x, boss.move.z - m.z), 0, { of: by.def.id }, by.fight.size || life.size);
    e.summoner = boss.id;
    by.adds.add(e.id);
    for (const id of boss.threat.entries.keys()) { e.threat.entries.set(id, 1); e.credit.add(id); }
    e.ai.reactAt = zone.now + 500 + i * 150;
    if (idle) { stopMoving(e.ai); forceCast(life, e, ENEMY_ABILITIES.e_choir_note!, 600_000); } else requestState(e, 'alert');
  }
}
