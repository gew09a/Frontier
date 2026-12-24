import { AREAS, ENEMIES, lineOfSightBlocked, resolveCollisions, valeSlope, valeWork } from '@frontier/shared';
import { createEnemy, type EnemyEntity } from '../../../sim/entities.ts';
import { addEntity, removeEntity, type Zone } from '../../../sim/zone.ts';
import { calls, castOf, extra, next, type Piece, type Run } from '../pieces.ts';

/**
 * A charcoal stack has to smoulder for sixteen days under its earth. Now and then one of them gets air, and then it
 * throws sparks into the heath. One blow of any kind puts a small fire out; one that is left alone catches, and stays.
 */
type P = { x: number; z: number };
const at = AREAS.smoulder;
/** The stack that has had enough: on the side one sees from Bet's fire, and the ground between it and her. */
const STACK: P = { x: at.x + 10.4, z: at.z - 5.2 }, HEATH: P = { x: at.x + 8, z: at.z - 1 };
/** So many with each breath, and one more of each for everybody who has come to help. */
const BREATHS = [3, 4, 4, 5] as const, HELP = 3;
const FIRST_MS = 5200, EVERY_MS = 8000, CATCHES_MS = 17_000;
const NEAR_M = 5, FAR_M = 17, APART_M = 3.2, MOST_MS = 90_000;
/** Out of ten that flew, this many may stay. */
const LOST = 0.3;

/** Somewhere in the heath where one can stand, not beside another of them, and in sight of the stack. */
function spot(zone: Zone, taken: readonly P[]): P | null {
  for (let i = 0; i < 40; i++) {
    const a = zone.rng() * Math.PI * 2, r = NEAR_M + zone.rng() * (FAR_M - NEAR_M), x = HEATH.x + Math.sin(a) * r, z = HEATH.z + Math.cos(a) * r, free = resolveCollisions(zone.collision, x, z, 0.8);
    if (Math.hypot(free.x - x, free.z - z) > 0.05 || valeSlope(x, z) > 0.5 || taken.some((t) => Math.hypot(t.x - x, t.z - z) < APART_M) || lineOfSightBlocked(zone.collision, HEATH.x, HEATH.z, x, z)) continue;
    return { x, z };
  }
  return null;
}
function spark(zone: Zone, run: Run, p: P): void {
  const e = createEnemy(zone.nextId(), ENEMIES.heath_fire, 1, p.x, p.z, zone.rng() * 6, 0, null, zone.collision);
  addEntity(zone, e);
  run.cast.add(e.id); run.part.set(e.id, `burns ${zone.now}`);
  run.of++;
}
const since = (run: Run, e: EnemyEntity): number => Number(run.part.get(e.id)!.slice(6));
const caught = (run: Run): number => [...run.part.values()].filter((w) => w === 'caught').length;

export const STACK_FIRE: Piece = {
  id: 'piece:stack', title: 'It Is Breathing', at: { x: HEATH.x, z: HEATH.z }, r: 34, stand: { x: at.x + 2, z: at.z + 1 }, hush: 60, everyMs: 11 * 60_000,
  // Bet has said who sleeps here. From then on it is one's own heath as well.
  meant: (p) => p.tales.done.includes('tale:crossed_out') || p.tales.active.some((t) => t.id === 'tale:crossed_out'),
  begin(zone, run) { run.text = 'One of the stacks is glowing'; extra(zone, run, 'heath_fire', 'The Stack', STACK.x, STACK.z, 0, 'stack'); calls(zone, 'bet', 'It\'s breathing! Oh no you don\'t. It\'s BREATHING!'); },
  tick(zone, run) {
    const age = zone.now - run.stepAt;
    for (const e of castOf(zone, run)) {
      if (run.part.get(e.id) === 'out') continue;
      if (e.state === 'dead') { run.part.set(e.id, 'out'); run.done++; continue; }
      e.awakeUntil = zone.now + 5000;
      if (zone.now - since(run, e) < CATCHES_MS) continue;
      // Too big for a blow now. It stays to be looked at until the thing is over.
      run.cast.delete(e.id); run.part.delete(e.id); removeEntity(zone, e.id);
      extra(zone, run, 'heath_blaze', 'Heather, Once', e.move.x, e.move.z, e.move.yaw, 'caught');
      if (caught(run) === 3) calls(zone, 'bet', 'That was the heather! It was doing so well!');
    }
    if (run.step < BREATHS.length) {
      if (age < (run.step === 0 ? FIRST_MS : EVERY_MS)) return null;
      const n = BREATHS[run.step]! + Math.min(HELP, Math.max(0, run.crew.size - 1)), taken = castOf(zone, run).filter((e) => e.state !== 'dead').map((e) => ({ x: e.move.x, z: e.move.z }));
      for (let i = 0; i < n; i++) { const p = spot(zone, taken); if (p) { spark(zone, run, p); taken.push(p); } }
      if (run.step === 0) calls(zone, 'bet', 'Hit them! Anything! Use your hat!');
      if (run.step === 2) calls(zone, 'bet', 'Behind you! No, the OTHER behind you!');
      next(zone, run, 'One blow puts a small fire out');
      return null;
    }
    const left = castOf(zone, run).some((e) => e.state !== 'dead');
    if (left && zone.now - run.began < MOST_MS) return null;
    const good = caught(run) <= run.of * LOST;
    calls(zone, 'bet', good ? 'If they ask in Larkwell: what smoke?' : 'Well. They can see THAT from Thornkeep.');
    return good ? 'good' : 'bad';
  },
  end: { good: 'It is asleep again. Sixteen days, and nobody has seen a flame.', bad: 'The heath is black as far as the brook. The charcoal is excellent.' },
  pay: (p, how) => ({ xp: Math.round(valeWork(Math.min(p.level, 5)) * (how === 'good' ? 0.8 : 0.4) / 5) * 5, coins: how === 'good' ? 40 : 15, goods: { potion: how === 'good' ? 2 : 1, ...(how === 'good' ? { stew: 1 } : {}) } }),
};
