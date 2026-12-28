import { inConvex, liftHeight, liftMoves, sheetOf, liftSheet, trueX, type Act, type LiftDef, type WireLift } from '@frontier/shared';
import { askGate, type BossRun } from './bosses.ts';
import type { DungeonLife } from './life.ts';
import { happen, perform } from './script.ts';

/** Floors that go up and down (shared/dungeons/lifts.ts). Here they are sent off, their gates open and shut, and whoever does not walk by himself is taken along. */
export interface LiftRun extends WireLift { level: string; /** Has it been told that it is there? */ told: boolean; /** Somebody has pulled the cord, and it leaves then. */ leaves: number }

export const startLifts = (all: readonly LiftDef[] = []): Record<string, LiftRun> => Object.fromEntries(all.map((l) => { const y = l.levels[l.start]!; return [l.id, { from: y, to: y, start: 0, end: 0, level: l.start, told: true, leaves: 0 }]; }));
const gatesOf = (l: LiftDef): string[] => [...new Set(Object.values(l.gates ?? {}).flat())];

export function sendLift(life: DungeonLife, id: string, level: string, seconds?: number): void {
  const def = life.def.lifts!.find((l) => l.id === id)!, l = life.lifts[id]!, { now } = life.zone;
  if (def.by || (l.level === level && now >= l.end)) return;
  life.lifts[id] = { from: liftHeight(life.def, def, life, now), to: def.levels[level]!, start: now, end: now + (seconds ?? def.seconds) * 1000, level, told: false, leaves: 0 };
  leavesFrom(life, def, l.level, level); life.version++;
}
/** What is open here and there stays open: it only goes a hand's breadth. */
function leavesFrom(life: DungeonLife, def: LiftDef, was: string, to: string): void { const stay = def.gates?.[to] ?? [], had = def.gates?.[was] ?? []; for (const g of gatesOf(def)) if (!(stay.includes(g) && had.includes(g))) askGate(life, g, false); }

/** Somebody pulls the cord: it comes, or it goes with whoever gets in. While it goes nobody is listening. */
export function pullCord(life: DungeonLife, act: Extract<Act, { t: 'cord' }>): void {
  const l = life.lifts[act.lift]!, { now } = life.zone;
  if (now < l.end || now < l.leaves) return;
  if (l.level !== act.here) { sendLift(life, act.lift, act.here); return; }
  l.leaves = now + act.boards;
  perform(life, [{ t: 'wait', ms: act.boards }, { t: 'lift', lift: act.lift, to: act.there }], null);
}
/** A fight is over: what it has moved goes back to where it belongs. */
export function calmLifts(life: DungeonLife, run: BossRun): void { for (const def of life.def.lifts ?? []) if (run.arena.has(def.room)) sendLift(life, def.id, def.start, 2); }

export function runLifts(life: DungeonLife): void {
  const { zone, def: { lifts } } = life; if (!lifts?.length) return;
  lifts.forEach((def, i) => {
    const l = life.lifts[def.id]!, sheet = liftSheet(life.def, i);
    if (def.by) {
      // Its clock has struck: it sets off, by itself.
      const level = def.by.at[life.phases.get(def.by.clock) ?? ''];
      if (level !== undefined && level !== l.level) { leavesFrom(life, def, l.level, level); l.level = level; l.told = false; l.end = zone.now + def.seconds * 1000; }
    }
    if (liftMoves(life.def, def, life, zone.now)) { const y = liftHeight(life.def, def, life, zone.now); for (const e of zone.enemies.values()) if (e.move.grounded && sheetOf(e.move.x) === sheet && inConvex(def.shape, trueX(e.move.x), e.move.z)) e.move.y = y; }
    if (l.told || zone.now < l.end) return;
    l.told = true; for (const g of def.gates?.[l.level] ?? []) askGate(life, g, true);
    happen(life, `lift:${def.id}:${l.level}`);
  });
}
