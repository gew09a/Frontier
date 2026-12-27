import { inConvex, liftGates, liftHeight, liftMiddle, groundOf, type Act, type DungeonDef, type WireLift } from '@frontier/shared';
import type { Entity } from '../../sim/entities.ts';
import type { BossRun } from './bosses.ts';
import type { DungeonLife } from './life.ts';
import { happen, perform } from './script.ts';

/** Floors that go up and down. Where one is follows from four numbers (shared/src/dungeons/lifts.ts); here it is sent off, its gates open and shut, and whoever does not walk by himself is taken along. */
export interface LiftRun extends WireLift { level: string; /** Has it been told that it is there? */ told: boolean; /** Somebody has pulled the cord, and it leaves then. */ leaves: number }

export const startLifts = (def: DungeonDef): Record<string, LiftRun> => Object.fromEntries((def.lifts ?? []).map((l) => { const y = l.levels[l.start]!; return [l.id, { from: y, to: y, start: 0, end: 0, level: l.start, told: true, leaves: 0 }]; }));

export function sendLift(life: DungeonLife, id: string, level: string, seconds: number): void {
  const def = life.def.lifts!.find((l) => l.id === id)!, l = life.lifts[id]!, { now } = life.zone;
  if (l.level === level && now >= l.end) return;
  life.lifts[id] = { from: liftHeight(l, now), to: def.levels[level]!, start: now, end: now + seconds * 1000, level, told: false, leaves: 0 };
  const stay = def.gates?.[level] ?? [], was = def.gates?.[l.level] ?? [];
  // What is open here and there stays open: it only goes a hand's breadth.
  for (const g of liftGates(def)) if (!(stay.includes(g) && was.includes(g))) life.setGate(g, false);
  life.version++;
}

/** Somebody pulls the cord: it comes, or it goes with whoever gets in. While it goes nobody is listening. */
export function callLift(life: DungeonLife, act: Extract<Act, { t: 'call' }>): void {
  const l = life.lifts[act.lift]!, { now } = life.zone;
  if (now < l.end || now < l.leaves) return;
  if (l.level !== act.here) { sendLift(life, act.lift, act.here, act.seconds); return; }
  l.leaves = now + act.boards;
  perform(life, [{ t: 'wait', ms: act.boards }, { t: 'lift', lift: act.lift, to: act.there, seconds: act.seconds }], null);
}

/** A fight is over: what it has moved goes back to where it belongs. */
export function calmLifts(life: DungeonLife, run: BossRun): void {
  for (const def of life.def.lifts ?? []) { const m = liftMiddle(def); if (run.arena.has(groundOf(life.def.id).roomAt(m.x, m.z)?.id ?? '')) sendLift(life, def.id, def.start, 2); }
}

export function runLifts(life: DungeonLife): void {
  const { zone } = life;
  for (const def of life.def.lifts ?? []) {
    const l = life.lifts[def.id]!;
    if (l.told) continue;
    const y = liftHeight(l, zone.now), take = (e: Entity): void => { if (e.move.grounded && inConvex(def.shape, e.move.x, e.move.z)) e.move.y = y; };
    for (const e of zone.enemies.values()) take(e);
    for (const p of zone.players.values()) take(p);
    if (zone.now < l.end) continue;
    l.told = true;
    for (const g of def.gates?.[l.level] ?? []) life.setGate(g, true);
    happen(life, `lift:${def.id}:${l.level}`);
  }
}
