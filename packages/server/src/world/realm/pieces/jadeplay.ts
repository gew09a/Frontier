import { contSlope, resolveCollisions, taleCoins, taleXp, waterAt, type Goods } from '@frontier/shared';
import type { NpcEntity, PlayerEntity } from '../../../sim/entities.ts';
import type { Zone } from '../../../sim/zone.ts';
import { crewOf, extra, extrasOf, lift, next, says, stepTo, type Piece, type Run } from '../../vale/pieces.ts';
import { jadeSpot } from './jadeways.ts';
import { carries } from './passing.ts';
import type { P } from './road.ts';

/**
 * What happens in Jadewater to whoever is there, and wants something of him: a sweeper of stone who would like one to lift one's feet, and a flame that
 * has to be kept under an umbrella, where the umbrella goes. Nobody is struck in either.
 */
const gap = (a: P, b: P): number => Math.hypot(a.x - b.x, a.z - b.z);
const pays = (goods: Goods): Piece['pay'] => (p, how) => { const l = Math.min(p.level, 32); return how === 'good' ? { xp: taleXp(l, 0.75), coins: taleCoins(l, 0.6), goods } : { xp: taleXp(l, 0.25), coins: 0 }; };
const isFree = (zone: Zone, p: P, r = 0.6): boolean => gap(resolveCollisions(zone.collision, p.x, p.z, r), p) < 0.05 && !waterAt(p.x, p.z) && contSlope(p.x, p.z) < 0.6;
/** The way through here on which most is free, so many metres to either side of the middle. */
function clearWay(zone: Zone, mid: P, half: number): { dx: number; dz: number } {
  let best = { dx: 0, dz: 1 }, most = -1;
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI, dx = Math.sin(a), dz = Math.cos(a); let n = 0; for (let s = -half; s <= half; s += 3) if (isFree(zone, { x: mid.x + dx * s, z: mid.z + dz * s }, 1)) n++; if (n > most) { most = n; best = { dx, dz }; } }
  return best;
}
function freeNear(zone: Zone, at: P, r = 0.6, most = 10): P {
  for (let d = 0; d <= most; d++) for (let i = 0; i < Math.max(1, d * 5); i++) { const a = (i / Math.max(1, d * 5)) * Math.PI * 2, p = { x: at.x + Math.sin(a) * d, z: at.z + Math.cos(a) * d }; if (isFree(zone, p, r)) return p; }
  return at;
}
const nearest = (people: readonly PlayerEntity[], at: P): PlayerEntity | undefined => [...people].sort((a, b) => gap(a.move, at) - gap(b.move, at))[0];
const turnTo = (e: NpcEntity, at: P): void => { e.spd = 0; e.move.yaw = Math.atan2(at.x - e.move.x, at.z - e.move.z); };

// ── By the Sunken Courts: lift your feet ────────────────────────────────────────

/** They were told to keep it nice until somebody comes back. This one has got as far as here. */
const STROKES = 4, HALTS_M = 2.3, WAITS_MS = 7000, PAST_M = 7, SWEEPS = 3.1, ROUND_MS = 2600;
interface Sweep { to: P | null; since: number; aloft: boolean; lifted: number; round: number; waited: number }
const sweeps = new WeakMap<Run, Sweep>();
const SWEEPER: Piece = {
  id: 'piece:sweeps', title: 'Mind the Broom', get at() { return jadeSpot('sweeps'); }, r: 44, hush: 62, everyMs: 15 * 60_000, meant: (p) => p.level >= 26 && p.level <= 35 && !p.self.combat,
  begin(zone, run) {
    run.text = 'Something heavy has come up out of the lake, and is sweeping'; const p = nearest([...zone.players.values()].filter((q) => q.state !== 'dead'), run.piece.at), m = p?.move ?? run.piece.at, w = clearWay(zone, m, 14), at = freeNear(zone, { x: m.x + w.dx * 15, z: m.z + w.dz * 15 }, 1);
    extra(zone, run, 'tomb_guardian', 'A Sweeper', at.x, at.z, Math.atan2(m.x - at.x, m.z - at.z), 'sweeper'); sweeps.set(run, { to: null, since: zone.now, aloft: false, lifted: 0, round: 0, waited: 0 });
  },
  tick(zone, run) {
    const s = sweeps.get(run), e = extrasOf(zone, run, 'sweeper')[0], people = crewOf(zone, run), age = zone.now - run.stepAt; if (!s || !e) return 'bad';
    carries(zone, run, e, { body: 'stone_broom', ahead: 1.15 }); const p = nearest(people, e.move); if (!p) return null;
    run.aim = { x: e.move.x, z: e.move.z };
    if (run.step === 0) { if (age > 3400) { run.of = STROKES; next(zone, run, 'He is sweeping towards you. When he stops before your feet, jump'); } else stepTo(zone, e, p.move, 1.1); return null; }
    if (run.step === 1) {
      const up = !p.move.grounded, off = up && !s.aloft; s.aloft = up;
      if (s.to) { if (stepTo(zone, e, s.to, SWEEPS) || zone.now - s.since > 5200) { s.to = null; s.since = zone.now; s.round++; } if (s.round >= STROKES + 2 || run.done >= STROKES) { if (!s.to) return next(zone, run, 'It is clean, as far as one can see'), null; } return null; }
      if (gap(e.move, p.move) > HALTS_M) { stepTo(zone, e, p.move, SWEEPS); s.waited = zone.now; return zone.now - run.began > 100_000 ? 'bad' : null; }
      turnTo(e, p.move);
      // Straight on under him while he is in the air, and round him if he will not have it.
      const on = (m: number, side: number): P => { const dx = p.move.x - e.move.x, dz = p.move.z - e.move.z, l = Math.hypot(dx, dz) || 1; return freeNear(zone, { x: p.move.x + (dx / l) * m - (dz / l) * side, z: p.move.z + (dz / l) * m + (dx / l) * side }, 0.9, 4); };
      if (off) { run.done++; s.to = on(PAST_M, 0); s.since = zone.now; if (run.done < STROKES) run.text = ['', 'Under you it is clean. He is coming back', 'He has seen a leaf. He is coming back', 'There is a corner that he is not content with'][run.done]!; return null; }
      if (zone.now - s.waited > WAITS_MS) { s.to = on(PAST_M, 3.4); s.since = zone.now + ROUND_MS; run.text = 'He has swept round you. It has taken him some time. Jump, the next time'; }
      return null;
    }
    // And then the other thing that he was told to do.
    turnTo(e, p.move);
    if (run.step === 2) { if (age > 2600) next(zone, run, 'He is holding out one arm, bent, as if there were a coat on it'); return null; }
    return age > 5200 ? (run.done >= STROKES - 1 ? 'good' : 'bad') : null;
  },
  end: { good: 'He has waited for a moment, and then he has gone on sweeping, down into the lake. Where he stood there is a button of jade.', bad: 'He has gone back into the lake. There is one spot which is not done, and it has the shape of your feet.' },
  pay: pays({ potion: 2 }),
};

// ── Up to the lamps: under the umbrella ─────────────────────────────────────────

const LAMPS = 6, APART = 11, UNDER_M = 2.7, WET_MS = 1300, LIT_M = 2, HIGH = 1.75;
interface Climb { posts: readonly P[]; lit: number; dry: number; to: P | null; pace: number; think: number; legs: number }
const climbs = new WeakMap<Run, Climb>();
const HURRIES = ['Sorry! Am I too fast? Sorry!', 'Left a bit! No! The other left! Sorry!', 'There\'s a drip there! Round it!', 'I run when I\'m frightened! It isn\'t you!'] as const;
const ASCENT: Piece = {
  id: 'piece:ascent', title: 'Nobody Need Know', get at() { return jadeSpot('ascent'); }, r: 52, hush: 70, everyMs: 15 * 60_000, meant: (p) => p.level >= 28 && p.level <= 36 && !p.self.combat,
  begin(zone, run) {
    run.text = 'Somebody is standing by six dark lamps with an umbrella, and does not know where to begin'; const { at } = run.piece, w = clearWay(zone, at, (LAMPS * APART) / 2), posts = Array.from({ length: LAMPS }, (_, i) => freeNear(zone, { x: at.x + w.dx * (i - (LAMPS - 1) / 2) * APART, z: at.z + w.dz * (i - (LAMPS - 1) / 2) * APART }, 0.7, 4));
    for (const [i, q] of posts.entries()) extra(zone, run, 'tally_post', '', q.x, q.z, 0, `post:${i}`);
    const m = freeNear(zone, { x: posts[0]!.x - w.dz * 2, z: posts[0]!.z + w.dx * 2 }); extra(zone, run, 'lizard_hunter', 'A Lamplighter, Late', m.x, m.z, Math.atan2(at.x - m.x, at.z - m.z), 'man'); climbs.set(run, { posts, lit: 0, dry: 0, to: null, pace: 3, think: 0, legs: 0 });
  },
  tick(zone, run) {
    const s = climbs.get(run), man = extrasOf(zone, run, 'man')[0], people = crewOf(zone, run), age = zone.now - run.stepAt; if (!s || !man) return 'bad';
    carries(zone, run, man, { body: 'umbrella', ahead: 0.7 }); const p = nearest(people, man.move);
    const light = (at: P, y: number, part: string): void => { const f = extrasOf(zone, run, part)[0] ?? extra(zone, run, 'lake_lantern', '', at.x, at.z, 0, part, zone.collision.height(at.x, at.z) + y); f.move.x = at.x; f.move.z = at.z; lift(zone, f, zone.collision.height(at.x, at.z) + y); zone.grid.update(f); };
    if (run.step === 0) { if (p) turnTo(man, p.move); if (age > 1800 && !run.part.has(-1)) { run.part.set(-1, 'a'); says(zone, man, 'Sorry! Have you a hand free? I\'ve got the umbrella, and I\'ve got the flame, and that\'s both of mine.'); } if (age > 6400) { says(zone, man, 'You take it! And stay under! It mustn\'t get WET!'); run.of = LAMPS; run.done = 1; s.lit = 1; s.dry = zone.now + 3500; next(zone, run, 'You have the flame. Keep under his umbrella, wherever he goes'); light(s.posts[0]!, HIGH, 'lit:0'); } return null; }
    if (run.step === 1) {
      if (!p) return null; run.aim = { x: man.move.x, z: man.move.z };
      const hand = { x: p.move.x + Math.cos(p.move.yaw) * 0.45, z: p.move.z - Math.sin(p.move.yaw) * 0.45 }; light(hand, 1.05, 'flame');
      const goal = s.posts[s.lit]!, far = gap(man.move, goal);
      // He goes where he thinks that it drips least, and he does not go evenly.
      if (!s.to || gap(man.move, s.to) < 0.6 || zone.now > s.think) {
        const near = far < 5, side = near ? 0 : (zone.rng() - 0.5) * 7, dx = goal.x - man.move.x, dz = goal.z - man.move.z, l = Math.hypot(dx, dz) || 1, m = near ? l : Math.min(l, 3.5 + zone.rng() * 2.5);
        s.to = near ? goal : freeNear(zone, { x: man.move.x + (dx / l) * m - (dz / l) * side, z: man.move.z + (dz / l) * m + (dx / l) * side }, 0.5, 3); s.pace = 2.2 + zone.rng() * 3.4; s.think = zone.now + 2600; if (++s.legs % 4 === 2) says(zone, man, HURRIES[(s.legs >> 2) % HURRIES.length]!);
      }
      if (far > LIT_M * 0.7) stepTo(zone, man, s.to, gap(man.move, p.move) > 7 ? 1.2 : s.pace); else turnTo(man, p.move);
      if (gap(man.move, p.move) <= UNDER_M) s.dry = zone.now;
      else if (zone.now - s.dry > WET_MS) { says(zone, man, 'It\'s out! Sorry! That was me! Come back to the last one!'); run.text = 'It has gone out. Keep under the umbrella'; s.dry = zone.now + 4200; const back = s.posts[s.lit - 1]!, q = freeNear(zone, { x: back.x + 1.2, z: back.z + 1.2 }); man.move.x = q.x; man.move.z = q.z; lift(zone, man, zone.collision.height(q.x, q.z)); zone.grid.update(man); s.to = null; run.part.set(-2, String(Number(run.part.get(-2) ?? 0) + 1)); }
      if (gap(p.move, goal) < LIT_M + 0.6 && far < LIT_M + 1.2) { light(goal, HIGH, `lit:${s.lit}`); s.lit++; run.done = s.lit; s.to = null; s.dry = zone.now + 1500; if (s.lit === LAMPS) { for (const f of extrasOf(zone, run, 'flame')) lift(zone, f, zone.collision.height(f.move.x, f.move.z) - 30); run.aim = null; says(zone, man, 'Is that all of them? And it isn\'t dark YET?'); next(zone, run, 'They are all lit, and one can still see one\'s hand'); } else run.text = 'Keep under his umbrella, on to the next'; }
      return zone.now - run.began > 140_000 ? 'bad' : null;
    }
    if (p) turnTo(man, p.move);
    if (run.step === 2 && age > 3600) { says(zone, man, 'Then I\'m EARLY. Nobody\'s going to know what to do.'); next(zone, run); return null; }
    return run.step === 3 && age > 4000 ? 'good' : null;
  },
  end: { good: 'Up at the windows they are looking out, one after another, and nobody says anything. It is the best thing that he has ever not heard.', bad: 'He is going up again from the first one. He says that it was him.' },
  pay: pays({ 'jadewater:leaf_crab': 2, potion: 1 }),
};

export const JADEPLAY: readonly Piece[] = [SWEEPER, ASCENT];
