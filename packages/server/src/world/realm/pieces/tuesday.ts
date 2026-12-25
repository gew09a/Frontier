import { TALES, TICK_MS, isPast, planOf, resolveCollisions, taleCoins, taleXp } from '@frontier/shared';
import { applyAura } from '../../../sim/combat/auras.ts';
import { snapshotAttacker } from '../../../sim/combat/rules.ts';
import type { NpcEntity, PlayerEntity } from '../../../sim/entities.ts';
import { emitAt, type Zone } from '../../../sim/zone.ts';
import { crewOf, extra, extrasOf, lift, next, says, stepTo, type Piece, type Run } from '../../vale/pieces.ts';

/**
 * Out on the Sheepwalks a man is standing on a post, and a ram is standing in front of it. He runs at whoever he is looking
 * at, in a straight line, because he has never learnt another. Whoever wants to help stands in front of the post, and then
 * does not.
 */
type P = { x: number; z: number };
const RAM = 'ram', POST = 'post', MAN = 'man';
const LOOKS_MS = 1100, WARNS_MS = 1450, TURNS_MS = 900, SITS_MS = 2600, RUNS = 13.5, RUN_M = 19, WIDE = 1.9, TALL_M = 1.72, NEAR_M = 34, MOST_MS = 170_000;
const BUTTS = 3, FOR_MORE = 3;
interface Ram { does: 'looks' | 'warns' | 'runs' | 'turns' | 'sits'; since: number; yaw: number; ran: number; missed: number; butted: number; /** Where he goes first, because something was in the way from here. */ to: P | null }
const minds = new WeakMap<Run, Ram>();
const dist = (a: P, b: P): number => Math.hypot(a.x - b.x, a.z - b.z);

let post: P | null = null;
/** Beside the second of the folds one comes to from High Fold, where there is most room to run. */
export function postAt(zone: Zone | null): P {
  if (post) return post;
  const plan = planOf('hollowdown')!, town = plan.places.get('hollowdown:high_fold')!.hub!.square, folds: P[] = [];
  for (const t of plan.things.filter((t) => t.id === 'hollowdown:tally_stick').sort((a, b) => dist(a, town) - dist(b, town))) if (folds.every((f) => dist(f, t) > 60)) folds.push(t);
  const fold = folds[1] ?? folds[0] ?? town;
  if (!zone) return fold;
  let best = fold as P, most = -1;
  for (let i = 0; i < 40; i++) {
    const a = i * 2.4, r = 9 + (i % 8) * 2, p = { x: fold.x + Math.sin(a) * r, z: fold.z + Math.cos(a) * r }; let free = 0;
    for (let k = 0; k < 24; k++) { const b = (k / 24) * Math.PI * 2; for (const d of [2, 5, 8, 11]) { const q = { x: p.x + Math.sin(b) * d, z: p.z + Math.cos(b) * d }, f = resolveCollisions(zone.collision, q.x, q.z, 0.7); if (dist(f, q) < 0.05) free++; } }
    if (free > most) { most = free; best = p; }
  }
  return post = { x: best.x, z: best.z };
}

const STARTS_M = 9, LANES = 24;
/** Is there anything between so far out, on this side, and the post? */
function isFree(zone: Zone, at: P, a: number): boolean {
  for (let d = 1.6; d <= STARTS_M + 4; d += 0.6) { const p = { x: at.x + Math.sin(a) * d, z: at.z + Math.cos(a) * d }; if (dist(resolveCollisions(zone.collision, p.x, p.z, 0.5), p) > 0.2) return false; }
  return true;
}
/** The side nearest to this one from which he has a clear run. Where there is none he takes what he gets. */
function laneFrom(zone: Zone, at: P, a: number, skip = 0): P {
  for (let k = skip; k <= LANES / 2; k++) for (const sign of k === 0 ? [1] : [1, -1]) { const b = a + (sign * k * Math.PI * 2) / LANES; if (isFree(zone, at, b)) return { x: at.x + Math.sin(b) * STARTS_M, z: at.z + Math.cos(b) * STARTS_M }; }
  return { x: at.x + Math.sin(a) * STARTS_M, z: at.z + Math.cos(a) * STARTS_M };
}

const needs = (run: Run): number => BUTTS + Math.min(FOR_MORE, Math.floor((run.crew.size - 1) / 2));
const set = (zone: Zone, m: Ram, does: Ram['does']): void => { m.does = does; m.since = zone.now; };
/** What he is about to do, and which way. */
export const ramOf = (run: Run): Readonly<Ram> | undefined => minds.get(run);
const LOOSER = ['Not THIS post! I LIVE here!', 'It\'s come loose! You\'ve LOOSENED it!', 'Has anybody got a taller one?', 'I can see my house from here! It\'s MOVING!'] as const;
const OUCH = ['That\'s how I got up here!', 'Aside! Not back! ASIDE!', 'He\'s nothing against you! He\'s like it with everybody!'] as const;

function charge(zone: Zone, run: Run, ram: NpcEntity, m: Ram, at: P, man: NpcEntity, people: readonly PlayerEntity[]): void {
  const age = zone.now - m.since;
  if (m.does === 'looks') {
    const p = people.reduce<PlayerEntity | null>((b, o) => (dist(o.move, ram.move) < NEAR_M && (!b || dist(o.move, ram.move) < dist(b.move, ram.move)) ? o : b), null);
    ram.spd = 0;
    if (!p) return;
    ram.move.yaw = Math.atan2(p.move.x - ram.move.x, p.move.z - ram.move.z);
    // Too near for a proper run: he goes back a few steps first, and never takes his eyes off anybody.
    if (dist(p.move, ram.move) < 6 && age < 3200) { const yaw = ram.move.yaw; stepTo(zone, ram, { x: ram.move.x - Math.sin(yaw) * 3, z: ram.move.z - Math.cos(yaw) * 3 }, 2.6); ram.move.yaw = yaw; return; }
    if (age < LOOKS_MS) return;
    m.yaw = ram.move.yaw; set(zone, m, 'warns');
    // Where he is going to run, for everybody to see. It is only wool and a hard forehead: nobody is hurt.
    emitAt(zone, { e: 'tele', id: zone.nextId(), src: ram.id, abil: 'e_trample', shape: { k: 'line', len: RUN_M, width: WIDE }, x: ram.move.x, z: ram.move.z, yaw: m.yaw, start: zone.now, end: zone.now + WARNS_MS }, ram.move.x, ram.move.z);
    return;
  }
  if (m.does === 'warns') { ram.spd = 0; ram.move.yaw = m.yaw; if (age >= WARNS_MS) { m.ran = 0; set(zone, m, 'runs'); } return; }
  if (m.does === 'runs') {
    const step = (RUNS * TICK_MS * 2) / 1000, x = ram.move.x + Math.sin(m.yaw) * step, z = ram.move.z + Math.cos(m.yaw) * step, free = resolveCollisions(zone.collision, x, z, 0.5);
    ram.spd = RUNS; ram.move.yaw = m.yaw; m.ran += step;
    const caught = people.filter((p) => dist(p.move, { x, z }) <= WIDE / 2 + 0.55);
    if (caught.length > 0) {
      // That was somebody, and somebody is as good as a post. He stops, and is pleased, and it does not count.
      for (const p of caught) applyAura(zone, p, 'brute_daze', snapshotAttacker(p), zone.now);
      ram.spd = 0; set(zone, m, 'turns'); says(zone, man, OUCH[m.butted++ % OUCH.length]!); return;
    }
    if (dist({ x, z }, at) < 1.35) {
      run.done++; ram.spd = 0; set(zone, m, 'sits'); says(zone, ram, run.done >= run.of ? 'Beh.' : 'BEHHH.');
      if (run.done < run.of) says(zone, man, LOOSER[(run.done - 1) % LOOSER.length]!);
      return;
    }
    // A hurdle will do as well as a post, as far as he is concerned. It does not count.
    if (dist(free, { x, z }) > 0.25 || m.ran >= RUN_M) { ram.spd = 0; if (dist(free, { x, z }) > 0.25) m.to = laneFrom(zone, at, Math.atan2(ram.move.x - at.x, ram.move.z - at.z), 1); set(zone, m, 'turns'); if (m.missed++ % 3 === 1) says(zone, man, 'He wants something to run INTO! Stand in FRONT of me!'); return; }
    ram.move.x = x; ram.move.z = z; ram.move.y = zone.collision.height(x, z); zone.grid.update(ram);
    return;
  }
  ram.spd = 0;
  if (age < (m.does === 'sits' ? SITS_MS : TURNS_MS)) return;
  // Something stood in his way. He will not do corners, but he does walk round to where there is none.
  if (m.to) { if (!stepTo(zone, ram, m.to, 4.2) && age < 7000) return; m.to = null; }
  // Never too far from his post.
  if (dist(ram.move, at) > 15) { if (!stepTo(zone, ram, { x: at.x + ((ram.move.x - at.x) / dist(ram.move, at)) * 13, z: at.z + ((ram.move.z - at.z) / dist(ram.move, at)) * 13 }, 4.2)) return; }
  set(zone, m, 'looks');
}

export const TUESDAY: Piece = {
  id: 'piece:post', title: 'Since Tuesday', get at() { return postAt(null); }, r: 44, hush: 42, get stand() { const p = postAt(null); return { x: p.x + 7, z: p.z + 6 }; }, everyMs: 12 * 60_000,
  // On the round of the folds, with the first one counted, and ever after.
  meant: (p) => p.level >= 8 && p.level <= 22 && (isPast(TALES['tale:hollowdown:headcount']!, p.level, (a) => p.tales.done.includes(a)) || p.tales.done.includes('tale:hollowdown:headcount') || p.tales.active.some((o) => o.id === 'tale:hollowdown:headcount' && o.parts[0]! >= 2)),
  begin(zone, run) {
    const at = postAt(zone), a = zone.rng() * 6.28;
    extra(zone, run, 'tally_post', '', at.x, at.z, 0, POST);
    const man = extra(zone, run, 'folk_miner', 'A Man Up a Post', at.x, at.z, a, MAN); lift(zone, man, zone.collision.height(at.x, at.z) + TALL_M);
    const from = laneFrom(zone, at, a);
    extra(zone, run, 'ram', 'The Old Gentleman', from.x, from.z, Math.atan2(at.x - from.x, at.z - from.z), RAM);
    minds.set(run, { does: 'turns', since: zone.now + 3000, yaw: 0, ran: 0, missed: 0, butted: 0, to: null });
    run.text = 'Somebody is standing on a post'; run.aim = at;
    says(zone, man, 'Don\'t come any closer! No, DO! He only wants SOMEBODY!');
  },
  tick(zone, run) {
    const m = minds.get(run), ram = extrasOf(zone, run, RAM)[0], man = extrasOf(zone, run, MAN)[0], at = postAt(zone), age = zone.now - run.stepAt, people = crewOf(zone, run);
    if (!m || !ram || !man) return 'bad';
    if (run.step === 0) { if (age > 3400) { run.of = needs(run); next(zone, run, 'Stand in front of the post, and then step aside'); says(zone, man, 'He runs STRAIGHT! He can\'t do corners!'); } return null; }
    if (run.step === 1) {
      charge(zone, run, ram, m, at, man, people);
      if (m.does === 'looks') man.move.yaw = Math.atan2(ram.move.x - man.move.x, ram.move.z - man.move.z);
      if (run.done >= run.of) { next(zone, run, 'He is having a lie down'); says(zone, man, 'He\'s sitting down. IS he sitting down? I\'ve been up here since TUESDAY!'); return null; }
      return zone.now - run.began > MOST_MS ? 'bad' : null;
    }
    // Down he gets, and goes home the long way round.
    if (age > 2600) { const y = zone.collision.height(man.move.x, man.move.z); if (man.move.y > y + 0.1 && dist(man.move, at) < 0.5) lift(zone, man, Math.max(y, man.move.y - 0.35)); else stepTo(zone, man, { x: at.x + (at.x - ram.move.x) * 4, z: at.z + (at.z - ram.move.z) * 4 }, 3.4); zone.grid.update(man); }
    return age > 8000 ? 'good' : null;
  },
  end: { good: 'He has a lie down, as if he had been meaning to. The man goes home the long way round.', bad: 'Nobody has given way. He has all day, and so has the post.' },
  pay: (p, how) => ({ xp: taleXp(Math.min(p.level, 12), how === 'good' ? 0.75 : 0.25), coins: how === 'good' ? taleCoins(Math.min(p.level, 12), 0.6) : 0, ...(how === 'good' ? { goods: { stew: 1, potion: 1 } } : {}) }),
};
