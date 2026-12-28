import { letsGo } from './leavers.ts';
import { ENEMIES, PEOPLE, PLACES, TALES, addThreat, oneByOne, planOf, regionOf, resolveCollisions, type EnemyId, type PersonId, type TaleDef, type TaleGoal } from '@frontier/shared';
import { requestState } from '../../sim/ai/types.ts';
import { createEnemy, createNpc, type NpcEntity, type PlayerEntity } from '../../sim/entities.ts';
import { openAir } from '../../sim/openAir.ts';
import { stir } from '../../sim/regions.ts';
import { nearbySafe } from '../../sim/safe.ts';
import { addEntity, emitAt, removeEntity, type Zone } from '../../sim/zone.ts';
import { advance, openGoals } from '../vale/tales.ts';
import { searchWay, type Search } from './path.ts';

/**
 * Things that happen once somebody has set them going: a place to hold against waves of enemies, and somebody
 * who walks somewhere and is set upon on the way. Nobody who is helped can die; what can fail is that
 * everybody who came to help has left or fallen. Then it is over, and can be begun again.
 */
type Defend = Extract<TaleGoal, { t: 'defend' }>;
type Escort = Extract<TaleGoal, { t: 'escort' }>;
export interface Scene {
  tale: TaleDef; i: number; goal: Defend | Escort;
  /** Everybody who takes part: who began it, and who has the same goal and is close by. */
  crew: Set<number>;
  /** Middle of what happens: the thing to hold, or the one who walks. */
  at: { x: number; z: number };
  /** Waves that have come, and who is left of them. */
  waves: number; foes: Set<number>;
  nextAt: number;
  /** Since when nobody of them has been left; and whether they have been told that they can sit down. */
  quietAt: number | null; rests: boolean;
  /** Last time anybody of the crew was near and on their feet. */
  heldAt: number;
  walker: { npc: number; who: PersonId; /** Null while they are still thinking about the way. */ search: Search | null; path: readonly { x: number; z: number }[]; next: number; walked: number; length: number; stuckAt: number; /** Closest to the next step so far, and to which one. */ best: number; bestOf: number; /** Has only just been asked: gives whoever asked time to hear the answer. */ hears: { by: number; until: number } | null } | null;
  thing: number | null;
  /** What they are reading just now. */
  text: string | null;
  /** Over and done: still there for a moment, so that one sees them arrive. */
  goneAt: number | null;
}
export interface RealmLife { /** People who are on the road with somebody, and not at home. */ away: Set<string>; scenes: Scene[] }

/** One may step this far away, and be gone for this long. */
const HOLD_M = 42, PATIENCE_MS = 12_000;
/** Somebody who walks waits when their company is further behind than this. */
const HEEL_M = 20;
/** Whoever has said yes stays for as long as it takes to read that, or until the other one sets off. */
const ANSWER_MS = 6500, LISTENS_M = 4.2;
const WALK_MS = 3.7;
/** Of every tick, while somebody looks for the way; and how deep they lie in the water when they have to swim. */
const THINK_MS = 8, SWIM_M = 1.15;
/**
 * After the last one of a wave has fallen; longer when all who are there are hurt, so that one can sit down and eat something;
 * and however it goes, the next one does not wait longer than this.
 */
const MOST_COME = 5, BREATH_MS = 4000, REST_MS = 25_000, HURT = 0.9, WAVE_MS = 40_000;

const near = (zone: Zone, s: Scene, r: number): PlayerEntity[] => [...s.crew].map((id) => zone.players.get(id)).filter((p): p is PlayerEntity => !!p && p.state !== 'dead' && Math.hypot(p.move.x - s.at.x, p.move.z - s.at.z) < r);
const same = (p: PlayerEntity, s: Pick<Scene, 'tale' | 'i'>): boolean => openGoals(p, TALES[s.tale.id]!.goals[s.i]!.t).some((o) => o.tale.id === s.tale.id && o.i === s.i);

function tell(zone: Zone, s: Scene, text: string | null): void { s.text = text; for (const id of s.crew) { const p = zone.players.get(id); if (p) tellOne(p, s); } }
function tellOne(p: PlayerEntity, s: Scene): void { p.outbox.push({ t: 'scene', tale: s.tale.id, text: s.text, ...(s.text ? { at: { x: Math.round(s.at.x), z: Math.round(s.at.z), r: HOLD_M } } : {}) }); }
/** Their client starts from nothing: whoever is still in the middle of it reads it again. */
export function tellScenes(zone: Zone, p: PlayerEntity): void { for (const s of zone.realm?.scenes ?? []) if (s.text && s.crew.has(p.id)) tellOne(p, s); }
const create = (zone: Zone, p: PlayerEntity, tale: TaleDef, i: number, goal: Defend | Escort, at: { x: number; z: number }): Scene => ({ tale, i, goal, crew: new Set([p.id]), at: { x: at.x, z: at.z }, waves: 0, foes: new Set(), nextAt: zone.now + 1800, quietAt: null, rests: false, heldAt: zone.now, walker: null, thing: null, text: null, goneAt: null });

/** The thing has been worked on: they are coming. */
export function beginDefence(zone: Zone, p: PlayerEntity, tale: TaleDef, i: number, thing: NpcEntity): void {
  if (!zone.realm || zone.realm.scenes.some((s) => s.thing === thing.id)) return;
  const s = create(zone, p, tale, i, tale.goals[i] as Defend, thing.move);
  s.thing = thing.id;
  zone.realm.scenes.push(s);
  tell(zone, s, 'They are coming');
}

/** "Let us go." Whoever is asked leaves their place and walks. */
export function beginEscort(zone: Zone, p: PlayerEntity, who: PersonId, answers = false): boolean {
  const open = openGoals(p, 'escort').find((o) => o.goal.who === who), realm = zone.realm;
  if (!open || !realm || realm.away.has(who)) return false;
  const home = [...zone.npcs.values()].find((e) => e.person?.id === who);
  if (!home) return false;
  const { goal, tale, i } = open, to = PLACES[goal.to], region = regionOf(goal.to), hub = region ? planOf(region)?.places.get(goal.to)?.hub : null, end = hub ? hub.square : to;
  const s = create(zone, p, tale, i, goal, home.move), d = PEOPLE[who];
  realm.away.add(who);
  // The continent puts corners to sleep, and whoever belongs to one with it. Briarvale does not, and there one goes on looking at the same face.
  const npc = zone.vale ? home : createNpc(zone.nextId(), 'person', d.name, null, home.move.x, home.move.z, home.move.yaw, zone.collision, { person: d });
  if (npc !== home) { removeEntity(zone, home.id); addEntity(zone, npc); }
  s.walker = { npc: npc.id, who, search: searchWay(zone.collision, { x: home.move.x, z: home.move.z }, { x: end.x, z: end.z }), path: [], next: 1, walked: 0, length: 0, stuckAt: zone.now, best: Infinity, bestOf: 0, hears: answers ? { by: p.id, until: zone.now + ANSWER_MS } : null };
  realm.scenes.push(s);
  tell(zone, s, `Stay with ${d.name}`);
  return true;
}

function sendWave(zone: Zone, s: Scene, crew: readonly PlayerEntity[]): void {
  // To somebody alone one of them comes, the strongest or each time another; to two and more all who are written down, and at least one for each of them.
  const written = s.goal.waves[s.waves]!, fights = oneByOne(written), plain = crew.length > 1 ? written : fights.find((f) => ENEMIES[f[0]!].rank !== 'normal') ?? fights[s.waves % fights.length]!, wave = Array.from({ length: Math.max(plain.length, Math.min(MOST_COME, crew.length)) }, (_, k) => plain[k % plain.length]!), from = zone.rng() * Math.PI * 2;
  s.waves++;
  s.nextAt = zone.now + WAVE_MS; s.quietAt = null; s.rests = false;
  wave.forEach((id: EnemyId, k) => {
    const def = ENEMIES[id], a = from + (k - (wave.length - 1) / 2) * 0.28, d = 17 + zone.rng() * 3, p = openAir(zone, s.at.x + Math.sin(a) * d, s.at.z + Math.cos(a) * d, def.radius);
    const e = createEnemy(zone.nextId(), def, s.goal.level, p.x, p.z, a + Math.PI, 0, null, zone.collision);
    // They came for whoever is here, and they do not go home.
    e.home.x = s.at.x; e.home.z = s.at.z;
    for (const c of crew) { addThreat(e.threat, c.id, 1 + zone.rng()); e.credit.add(c.id); }
    e.ai.reactAt = zone.now + 300 + k * 200;
    requestState(e, 'alert');
    e.awakeUntil = zone.now + 5000;
    addEntity(zone, e);
    s.foes.add(e.id);
  });
}

export function runScenes(zone: Zone): void {
  const { realm } = zone;
  if (!realm || realm.scenes.length === 0) return;
  let over = false;
  for (const s of realm.scenes) if (step(zone, s)) { over = true; end(zone, s); }
  if (over) realm.scenes = realm.scenes.filter((s) => s.goneAt !== -1);
}

/** True when there is nothing left of it. */
function step(zone: Zone, s: Scene): boolean {
  if (s.goneAt !== null) return zone.now >= s.goneAt;
  // Whoever has the same goal and comes by takes part, and whoever has gone to another world and come back comes by anew.
  for (const id of s.crew) if (!zone.players.has(id)) s.crew.delete(id);
  if (zone.tick % 10 === 0) for (const p of zone.players.values()) if (!s.crew.has(p.id) && p.state !== 'dead' && Math.hypot(p.move.x - s.at.x, p.move.z - s.at.z) < HOLD_M * 0.7 && same(p, s)) { s.crew.add(p.id); tellOne(p, s); }
  const crew = near(zone, s, HOLD_M);
  if (crew.length > 0) s.heldAt = zone.now; else if (zone.now - s.heldAt > PATIENCE_MS) { tell(zone, s, null); return true; }
  // Whoever loses sight of us gives up and runs home, and nobody can touch him on the way: home is where we are now. It was where we had been when he came, and there a marksman ran to and fro behind a wall for six minutes.
  for (const id of s.foes) { const e = zone.enemies.get(id); if (!e || e.state === 'dead') s.foes.delete(id); else { e.awakeUntil = zone.now + 5000; e.home.x = s.at.x; e.home.z = s.at.z; if (e.state === 'idle' && crew.length > 0) { addThreat(e.threat, crew[0]!.id, 1); requestState(e, 'alert'); } } }
  return s.walker ? walk(zone, s, crew) : hold(zone, s, crew);
}

function hold(zone: Zone, s: Scene, crew: readonly PlayerEntity[]): boolean {
  if (s.foes.size === 0 && s.waves === s.goal.waves.length) return succeed(zone, s);
  let due = s.nextAt;
  if (s.foes.size > 0) s.quietAt = null;
  else {
    s.quietAt ??= zone.now;
    // It stays quiet until one of them is on their feet again, and no longer than that takes with a piece of bread. The first ones wait as well: one had a fight on the way here.
    const hurt = crew.length > 0 && crew.every((p) => p.hp < p.stats.maxHp * HURT), first = s.waves === 0;
    due = first ? (hurt ? s.quietAt + REST_MS : due) : Math.min(due, s.quietAt + (hurt ? REST_MS : BREATH_MS));
    if (hurt && !s.rests) { s.rests = true; tell(zone, s, first ? 'Not yet. Sit down for a moment' : 'It has gone quiet. Sit down for a moment'); }
  }
  if (crew.length > 0 && zone.now >= due && s.waves < s.goal.waves.length) { sendWave(zone, s, crew); tell(zone, s, s.goal.waves.length > 1 ? `Wave ${s.waves} of ${s.goal.waves.length}` : 'Hold your ground'); }
  return false;
}

/**
 * Where nobody is set upon any more: a wave comes from twenty metres off, and nothing hostile goes into a village. Those who came when
 * the one they were after stood at the first houses ran to and fro outside, and nobody could touch them.
 */
const SHELTER_M = 22;
const sheltered = (zone: Zone, x: number, z: number): boolean => nearbySafe(zone, x, z, SHELTER_M) !== undefined;
/** So much of a way lies where one can be set upon. */
function inTheOpen(zone: Zone, path: readonly { x: number; z: number }[]): number {
  let open = 0;
  for (let i = 1; i < path.length; i++) { const a = path[i - 1]!, b = path[i]!, d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.round(d / 2)); for (let k = 0; k < n; k++) if (!sheltered(zone, a.x + ((b.x - a.x) * (k + 0.5)) / n, a.z + ((b.z - a.z) * (k + 0.5)) / n)) open += d / n; }
  return open;
}

function walk(zone: Zone, s: Scene, crew: readonly PlayerEntity[]): boolean {
  const w = s.walker!, e = zone.npcs.get(w.npc);
  if (!e) return true;
  s.at.x = e.move.x; s.at.z = e.move.z;
  // Whoever waits is not stuck: otherwise they leave out a corner of the way after every fight, and that corner went round a wall.
  const stop = (): false => { e.spd = 0; w.stuckAt = zone.now; return false; };
  if (w.search) {
    const path = w.search.advance(THINK_MS);
    if (!path) return stop();
    w.search = null; w.path = path; w.length = inTheOpen(zone, path); w.stuckAt = zone.now;
  }
  if (w.hears) { const by = zone.players.get(w.hears.by); if (by && zone.now < w.hears.until && Math.hypot(by.move.x - e.move.x, by.move.z - e.move.z) < LISTENS_M) return stop(); w.hears = null; }
  // Set upon after equal parts of the way, and nobody walks on through a fight.
  if (s.foes.size > 0 || crew.length === 0) return stop();
  if (s.waves < s.goal.waves.length && w.walked > (w.length * (s.waves + 1)) / (s.goal.waves.length + 1)) { sendWave(zone, s, crew); tell(zone, s, `They have found ${e.name}`); return stop(); }
  if (crew.every((p) => Math.hypot(p.move.x - e.move.x, p.move.z - e.move.z) > HEEL_M)) return stop();
  const to = w.path[w.next];
  if (!to) {
    e.spd = 0;
    const text = (s.goal as Escort).says;
    if (text) emitAt(zone, { e: 'say', id: e.id, text }, e.move.x, e.move.z);
    return succeed(zone, s);
  }
  const dx = to.x - e.move.x, dz = to.z - e.move.z, d = Math.hypot(dx, dz), step = Math.min(d, WALK_MS * 0.05);
  // Getting closer is what counts, not moving: along a fence and back again is no way.
  if (w.bestOf !== w.next || d < w.best - 0.25) { w.best = d; w.bestOf = w.next; w.stuckAt = zone.now; }
  if (d < 0.6 || zone.now - w.stuckAt > 2500) { w.next++; w.stuckAt = zone.now; return false; }
  const p = resolveCollisions(zone.collision, e.move.x + (dx / d) * step, e.move.z + (dz / d) * step, 0.45), gone = Math.hypot(p.x - e.move.x, p.z - e.move.z);
  // Round a tree rather than into it.
  const slide = gone < step * 0.4 ? resolveCollisions(zone.collision, e.move.x - (dz / d) * step, e.move.z + (dx / d) * step, 0.45) : p;
  e.move.yaw = Math.atan2(slide.x - e.move.x, slide.z - e.move.z);
  e.move.x = slide.x; e.move.z = slide.z; e.move.y = Math.max(zone.collision.height(slide.x, slide.z), (zone.collision.water?.(slide.x, slide.z)?.level ?? -Infinity) - SWIM_M);
  e.spd = WALK_MS;
  if (!sheltered(zone, slide.x, slide.z)) w.walked += step;
  zone.grid.update(e);
  return false;
}

function succeed(zone: Zone, s: Scene): boolean {
  tell(zone, s, null);
  for (const p of near(zone, s, HOLD_M * 1.4)) advance(p, s.tale.id, s.i);
  // Whoever has just fallen beside it has done their part as well.
  for (const id of s.crew) { const p = zone.players.get(id); if (p?.state === 'dead' && Math.hypot(p.move.x - s.at.x, p.move.z - s.at.z) < HOLD_M) advance(p, s.tale.id, s.i); }
  // What was in the net is out of it, and does not wait to be thanked.
  if (s.goal.t === 'defend' && s.goal.thing === 'heavy_net') letsGo(zone, 'bogling_boots', '', PEOPLE.boot, { x: PEOPLE.boot.x - 9, z: PEOPLE.boot.z - 16 }, 'Hrrp!', 5200, 4.6);
  s.goneAt = zone.now + (s.walker ? 7000 : 0);
  return false;
}

/** Everything as it was: whoever is left of the waves goes, and who walked is at home again. */
function end(zone: Zone, s: Scene): void {
  for (const id of s.foes) if (zone.enemies.get(id)?.state !== 'dead') removeEntity(zone, id);
  if (s.walker) {
    removeEntity(zone, s.walker.npc);
    zone.realm!.away.delete(s.walker.who);
    const d = PEOPLE[s.walker.who];
    // The continent wakes that corner up again, and they are in it. Briarvale is never put to sleep.
    if (zone.vale) addEntity(zone, createNpc(zone.nextId(), 'person', d.name, null, d.x, d.z, d.yaw, zone.collision, { person: d })); else stir(zone, d.x, d.z, 1);
  }
  const thing = s.thing === null ? undefined : zone.npcs.get(s.thing);
  if (thing) thing.backAt = zone.now + 3000;
  s.goneAt = -1;
}
