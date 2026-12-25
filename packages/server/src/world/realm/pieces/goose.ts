import { TALES, isPast, planOf, resolveCollisions, taleCoins, taleXp, type PersonId } from '@frontier/shared';
import { applyAura } from '../../../sim/combat/auras.ts';
import { snapshotAttacker } from '../../../sim/combat/rules.ts';
import type { NpcEntity, PlayerEntity } from '../../../sim/entities.ts';
import type { Zone } from '../../../sim/zone.ts';
import { calls, crewOf, extra, extrasOf, next, personOf, says, stepTo, type Piece, type Run } from '../../vale/pieces.ts';

/**
 * Wethercross has one cell, and one prisoner. When she is out everybody runs, some of them after her. She has to be got
 * hold of three times: twice she does not see it that way. Then she walks in front, as if it had been her idea.
 */
type P = { x: number; z: number };
const PENN = 'hollowdown:penn' as PersonId, LETTIE = 'hollowdown:lettie' as PersonId, DORRIE = 'hollowdown:dorrie' as PersonId;
let square: P | null = null;
const mid = (): P => (square ??= planOf('hollowdown')!.places.get('hollowdown:wethercross')!.hub!.square);
/** The cell is under the town hall, between the stone piers, where one passes the food in without stooping. Where there is no hall it is where the Constable stands. */
const cell = (penn: NpcEntity | null | undefined): P | null => planOf('hollowdown')!.places.get('hollowdown:wethercross')!.hub!.doors.get('tolbooth') ?? penn?.move ?? null;
/** She stays within this of the well, because that is where people are. */
const PATCH_M = 24, SEES_M = 8.5, HOLDS_M = 1.45;
/** Slower than anybody, except when somebody has just had her by the wing. */
const WALKS = 1.5, RUNS = 5.1, TEARS = 8.6, LOOSE_MS = 1700, STRUTS = 2.6, MOST_MS = 130_000;
const HOLDS = 3, FOR_MORE = 3;
interface Goose { to: P; looseUntil: number; thinkAt: number }
const minds = new WeakMap<Run, Goose>();
const dist = (a: P, b: P): number => Math.hypot(a.x - b.x, a.z - b.z);

/** Of a dozen places she could run to, the one furthest from everybody, not through anybody, and not into a wall. */
function away(zone: Zone, from: P, people: readonly P[]): P {
  let best = mid(), most = -Infinity;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + zone.rng() * 0.3, r = 7 + zone.rng() * 6, p = { x: from.x + Math.sin(a) * r, z: from.z + Math.cos(a) * r };
    if (dist(p, mid()) > PATCH_M) continue;
    const free = resolveCollisions(zone.collision, p.x, p.z, 0.5), half = { x: (from.x + p.x) / 2, z: (from.z + p.z) / 2 }, f2 = resolveCollisions(zone.collision, half.x, half.z, 0.4);
    if (dist(free, p) > 0.1 || dist(f2, half) > 0.1) continue;
    const worth = Math.min(...people.map((q) => Math.min(dist(p, q), dist(half, q) * 1.6)), 30) + zone.rng() * 1.5;
    if (worth > most) { most = worth; best = p; }
  }
  return best;
}
const needs = (run: Run): number => HOLDS + Math.min(FOR_MORE, Math.floor((run.crew.size - 1) / 2));

export const GOOSE: Piece = {
  id: 'piece:goose', title: 'At Large', get at() { return mid(); }, r: 46, get stand() { const m = mid(); return { x: m.x + 5, z: m.z + 4 }; }, everyMs: 13 * 60_000,
  // Whoever has done the Constable a favour has heard about her.
  meant: (p) => p.level <= 24 && (isPast(TALES['tale:hollowdown:tollgate']!, p.level, (a) => p.tales.done.includes(a)) || p.tales.done.some((t) => t === 'tale:hollowdown:tollgate' || t === 'tale:hollowdown:headcount')),
  begin(zone, run) {
    const door = cell(personOf(zone, PENN)), at = door ? { x: door.x + 1.6, z: door.z + 1.4 } : mid(), e = extra(zone, run, 'goose', 'The Prisoner', at.x, at.z, 0, 'loose');
    minds.set(run, { to: { x: e.move.x, z: e.move.z }, looseUntil: 0, thinkAt: 0 });
    run.text = 'The cell in Wethercross is open';
    calls(zone, PENN, 'She\'s out! Nobody run! That\'s what she WANTS!');
  },
  tick(zone, run) {
    const age = zone.now - run.stepAt, mind = minds.get(run), e = extrasOf(zone, run)[0], people = crewOf(zone, run).filter((p) => p.state !== 'dead');
    if (!mind || !e) return 'bad';
    run.aim = { x: e.move.x, z: e.move.z };
    if (run.step === 0) { if (age > 3200) { run.of = needs(run); next(zone, run, 'Get hold of her'); calls(zone, LETTIE, 'One goose! Yan!'); } return null; }
    if (run.step === 1) { flee(zone, run, e, mind, people); if (run.done >= run.of) { run.part.set(e.id, 'held'); next(zone, run, 'Walk her back to her cell'); calls(zone, PENN, 'Don\'t carry her! She likes to walk in by herself!'); } return zone.now - run.began > MOST_MS ? gone(zone, run) : null; }
    if (run.step === 2) {
      // In front of whoever has caught her, with her neck up.
      const home = cell(personOf(zone, PENN)), p = people.find((o) => o.id === Number(run.part.get(-1))) ?? people[0];
      if (!home) return 'good';
      if (dist(e.move, home) < 2.6) { e.spd = 0; e.move.yaw = Math.atan2(home.x - e.move.x, home.z - e.move.z); next(zone, run, 'In she goes'); calls(zone, PENN, 'Affray, resisting, and a bun. In you go, madam.'); return null; }
      run.aim = { x: home.x, z: home.z };
      if (p && dist(p.move, e.move) < 6) stepTo(zone, e, home, STRUTS); else e.spd = 0;
      return zone.now - run.began > MOST_MS + 60_000 ? gone(zone, run) : null;
    }
    return age > 3800 ? 'good' : null;
  },
  end: { good: 'She is back inside. She has the better bed.', bad: 'Last seen on the Dawnhold road, walking, in no hurry.' },
  pay: (p, how) => ({ xp: taleXp(Math.min(p.level, 11), how === 'good' ? 0.7 : 0.25), coins: how === 'good' ? taleCoins(Math.min(p.level, 11), 0.6) : 0, ...(how === 'good' ? { goods: { stew: 2 } } : {}) }),
};

function gone(zone: Zone, _run: Run): 'bad' { calls(zone, DORRIE, 'Let her go, Osric! She\'ll be back when it rains!'); return 'bad'; }

const PENN_SAYS = ['Mind the end with the beak!', 'And the other end!', 'She\'s going for the bread! She ALWAYS goes for the bread!'] as const;
function flee(zone: Zone, run: Run, e: NpcEntity, mind: Goose, people: readonly PlayerEntity[]): void {
  const near = people.reduce<{ p: PlayerEntity; d: number } | null>((b, p) => { const d = dist(p.move, e.move); return !b || d < b.d ? { p, d } : b; }, null), torn = zone.now < mind.looseUntil;
  if (near && near.d < HOLDS_M && !torn) {
    run.done++; run.part.set(-1, String(near.p.id));
    if (run.done < run.of) {
      // She has a view on that.
      applyAura(zone, near.p, 'brute_daze', snapshotAttacker(near.p), zone.now);
      says(zone, e, 'HONK.');
      calls(zone, PENN, PENN_SAYS[(run.done - 1) % PENN_SAYS.length]!);
      mind.looseUntil = zone.now + LOOSE_MS; mind.to = away(zone, e.move, people.map((p) => p.move)); mind.thinkAt = zone.now + LOOSE_MS;
    } else e.spd = 0;
    return;
  }
  const scared = near !== null && near.d < SEES_M;
  if (zone.now >= mind.thinkAt || dist(mind.to, e.move) < 0.8) {
    if (scared) { mind.to = away(zone, e.move, people.map((p) => p.move)); mind.thinkAt = zone.now + 1400; }
    // Nobody after her: then she has a look at the bread.
    else if (zone.now >= mind.thinkAt) { const a = zone.rng() * 6.28, r = 2 + zone.rng() * 5; mind.to = { x: mid().x + Math.sin(a) * r, z: mid().z + Math.cos(a) * r }; mind.thinkAt = zone.now + 3500; }
  }
  if (stepTo(zone, e, mind.to, torn ? TEARS : scared ? RUNS : WALKS)) e.spd = 0;
}
