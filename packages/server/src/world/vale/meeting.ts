import { contSlope, lakeAt, lineOfSightBlocked, resolveCollisions, valeSlope, waterAt } from '@frontier/shared';
import { steerToward } from '../../sim/ai/steering.ts';
import type { NpcEntity, PlayerEntity } from '../../sim/entities.ts';
import type { Zone } from '../../sim/zone.ts';
import { crewOf, extra, extrasOf, lift, next, says, stepTo, type Piece, type Run } from './pieces.ts';

/**
 * Between one piece of work and the next somebody comes up and has something to say. Nobody is asked to click
 * anything: one can stand still, or walk on, and it comes out differently. Half a minute each, and then he is gone.
 */
export type P = { x: number; z: number };
export type Line = readonly [text: string, ms: number];
export interface Meeting {
  id: string; title: string; readonly at: P; r: number;
  body: string; name: string;
  /** What one reads while he is still on his way. */
  comes: string;
  meant(p: PlayerEntity): boolean;
  /** Once he is there: how it came out, or null while it goes on. */
  tick(m: Talk): 'good' | 'bad' | null;
  end: Piece['end'];
  /** Whatever else goes on beside it, from the first moment to the last. */
  beside?(zone: Zone, run: Run, e: NpcEntity, p: PlayerEntity): void;
  /** Of what a piece of work pays at that level, and what he had on him. */
  share: number; coins: number; goods?: ReturnType<Piece['pay']>['goods'];
  /** What he has to say is as good anywhere in his country: he looks for people (pieces.ts). */
  roams?: true;
}
/** A conversation: who, with whom, and how far they have got. */
export interface Talk { zone: Zone; run: Run; e: NpcEntity; p: PlayerEntity; mem: Memory; age: number }
interface Memory { line: number; due: number; since: number; tries: number; to: P | null; way?: Way }
/** How near he has got on his way here, when that was, and how many metres he is still climbing. */
interface Way { best: number; at: number; over: number }
const memories = new WeakMap<Run, Memory>();

const NEAR_M = 3, COMES = 6.4, FROM_M = 24, GIVES_UP_MS = 30_000, STUCK_MS = 2500, OVER_M = 3, CLIMBS = 0.35, MOST_MS = 150_000, LEAVES = 4.2;
export const far = (a: { move: P }, b: { move: P }): number => Math.hypot(a.move.x - b.move.x, a.move.z - b.move.z);
export const look = (e: NpcEntity, at: P): void => { e.spd = 0; e.move.yaw = Math.atan2(at.x - e.move.x, at.z - e.move.z); };
const nearest = (all: readonly PlayerEntity[], to: P): PlayerEntity | undefined => [...all].sort((a, b) => Math.hypot(a.move.x - to.x, a.move.z - to.z) - Math.hypot(b.move.x - to.x, b.move.z - to.z))[0];

/** At one's side, however fast one goes: he has come to say something, and says it on the way. */
export function keepUp(zone: Zone, e: NpcEntity, p: PlayerEntity): boolean { if (far(e, p) <= NEAR_M) { look(e, p.move); return true; } stepTo(zone, e, p.move, Math.max(COMES, p.spd + 2.5)); return false; }
/** On his way here. He goes round what he can go round; but he does not run up and down before a fence until one has gone: then he climbs over it. */
function comes(zone: Zone, e: NpcEntity, p: PlayerEntity, mem: Memory): boolean {
  const left = far(e, p), way = (mem.way ??= { best: left, at: zone.now, over: 0 });
  if (way.over > 0 && left > NEAR_M) {
    e.move.x += ((p.move.x - e.move.x) / left) * CLIMBS; e.move.z += ((p.move.z - e.move.z) / left) * CLIMBS; look(e, p.move); lift(zone, e, zone.collision.height(e.move.x, e.move.z)); zone.grid.update(e);
    way.over -= CLIMBS; way.best = far(e, p); way.at = zone.now; return false;
  }
  if (left < way.best - 0.4) { way.best = left; way.at = zone.now; } else if (zone.now - way.at > STUCK_MS) way.over = OVER_M;
  return keepUp(zone, e, p);
}
/** The next thing he has to say, when the last one has been read. True when he has said it all. */
export function speak({ zone, e, mem }: Talk, lines: readonly Line[]): boolean {
  if (zone.now < mem.due) return false;
  const l = lines[mem.line];
  if (!l) return true;
  says(zone, e, l[0]); mem.line++; mem.due = zone.now + l[1];
  return false;
}
/** On to the next part of it, with its own lines. */
export function on({ zone, run, mem }: Talk, step: number, text?: string): null { next(zone, run, text); run.step = step; mem.line = 0; mem.due = zone.now; mem.since = zone.now; return null; }
/** Off he goes, straight away from whoever he has been talking to. True when he is far enough to be gone. */
export function leaves({ zone, e, p, mem }: Talk, to?: P, pace = LEAVES): boolean {
  if (!mem.to) { const dx = e.move.x - p.move.x, dz = e.move.z - p.move.z, d = Math.hypot(dx, dz) || 1; mem.to = to ?? { x: e.move.x + (dx / d) * 30, z: e.move.z + (dz / d) * 30 }; }
  return stepTo(zone, e, mem.to, pace) || far(e, p) > 22 || zone.now - mem.since > 9000;
}
/** Whether he gets there on foot, walking as he will walk: round a tree, but not through a garden wall. */
function gets(zone: Zone, from: P, to: P): boolean {
  let { x, z } = from;
  for (let i = 0; i < 90; i++) {
    if (Math.hypot(to.x - x, to.z - z) < NEAR_M) return true;
    const d = steerToward(zone.collision, x, z, to.x, to.z, 0.35, 0);
    if (d.x === 0 && d.z === 0) return false;
    const free = resolveCollisions(zone.collision, x + d.x * 0.5, z + d.z * 0.5, 0.35);
    x = free.x; z = free.z;
  }
  return false;
}
const dry = (zone: Zone, x: number, z: number): boolean => (zone.vale ? lakeAt(x, z) >= 1 && valeSlope(x, z) <= 0.5 : !waterAt(x, z) && contSlope(x, z) <= 0.5);
/** Somewhere he can come from: out of sight if there is such a place, and never from behind a wall. */
function whence(zone: Zone, p: PlayerEntity): P {
  const spots: { x: number; z: number; hidden: boolean }[] = [];
  for (let i = 0; i < 40; i++) {
    const a = zone.rng() * Math.PI * 2, x = p.move.x + Math.sin(a) * FROM_M, z = p.move.z + Math.cos(a) * FROM_M, free = resolveCollisions(zone.collision, x, z, 0.6);
    if (Math.hypot(free.x - x, free.z - z) > 0.05 || !dry(zone, x, z) || Math.abs(zone.collision.height(x, z) - p.move.y) > 5) continue;
    spots.push({ x, z, hidden: lineOfSightBlocked(zone.collision, p.move.x, p.move.z, x, z) });
  }
  return spots.sort((a, b) => Number(b.hidden) - Number(a.hidden)).find((q) => gets(zone, q, p.move)) ?? { x: p.move.x - Math.sin(p.move.yaw) * 4, z: p.move.z - Math.cos(p.move.yaw) * 4 };
}

/** `work`: what a piece of work pays there, by level. */
export const meeting = (d: Meeting, work: (level: number) => number): Piece => ({
  id: `piece:${d.id}`, title: d.title, get at() { return d.at; }, r: d.r, hush: d.r + 25, everyMs: 16 * 60_000, ...(d.roams ? { roams: true as const } : {}),
  meant: (p) => !p.self.combat && d.meant(p),
  begin(zone, run) {
    const { at: middle } = run.piece, p = nearest([...zone.players.values()].filter((q) => q.state !== 'dead'), middle);
    run.text = d.comes;
    memories.set(run, { line: 0, due: 0, since: zone.now, tries: 0, to: null });
    const at = p ? whence(zone, p) : middle; extra(zone, run, d.body, d.name, at.x, at.z, p ? Math.atan2(p.move.x - at.x, p.move.z - at.z) : 0, 'comes');
  },
  tick(zone, run) {
    const e = extrasOf(zone, run)[0], mem = memories.get(run);
    if (!e || !mem || zone.now - run.began > MOST_MS) return 'bad';
    const p = nearest(crewOf(zone, run), e.move);
    if (!p) return null;
    run.aim = { x: e.move.x, z: e.move.z }; d.beside?.(zone, run, e, p);
    // He waits until one has a hand free, at a distance.
    if (p.self.combat && e.state !== 'dead') { look(e, p.move); mem.due += 100; run.stepAt += 100; mem.since += 100; if (mem.way) mem.way.at += 100; return null; }
    if (run.step === 0) {
      if (!comes(zone, e, p, mem)) return zone.now - run.stepAt > GIVES_UP_MS ? 'bad' : null;
      on({ zone, run, e, p, mem, age: 0 }, 1, `${d.name} wants a word`);
    }
    return d.tick({ zone, run, e, p, mem, age: zone.now - run.stepAt });
  },
  end: d.end,
  pay: (p, how) => ({ xp: Math.round((work(p.level) * d.share * (how === 'good' ? 1 : 0.4)) / 5) * 5, coins: how === 'good' ? d.coins : 0, ...(how === 'good' && d.goods ? { goods: d.goods } : {}) }),
});
