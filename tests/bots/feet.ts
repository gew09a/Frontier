import { ABILITIES, INPUT_DT, PLAYER_SPEED, copyMoveState, createMoveState, groundFor, inConvex, placed, playedOf, sheetOf, startDash, stepMovement, trueX, type CollisionWorld, type DungeonDef, type MoveState } from '../../packages/shared/src/index.ts';
import { dungeonWorld } from '../../packages/shared/src/dungeons/check.ts';

/**
 * Wherever feet can get to: from a place on, with everything they can do. Runs, jumps, dashes as long as anybody has them, out of the run and out of the jump, off every
 * edge and steering in the fall, on the game's own ground with its own steps. What a designer has not thought of, this finds: a wall one can hop over, a roof one can drop on,
 * a cliff that costs three fifths of a life and saves half an hour.
 *
 * It goes on from every new square metre it has set foot on, by the metres it has walked in `counts` (the shortest first): so what it says is not that there is a way,
 * but how little of those rooms the shortest one needs.
 */
export interface Stand { x: number; y: number; z: number; room: string; /** Metres walked in the rooms that count. */ cost: number; from: number; how: string }
export interface Tread { readonly stands: readonly Stand[]; /** The cheapest place in a room that has been reached, or null. */ first(room: string): Stand | null; /** How one got there, from the beginning. */ way(s: Stand): Stand[] }
export interface FeetOptions {
  from?: { x: number; z: number; tier?: string }; open?: ReadonlySet<string>;
  /** Metres in these rooms are what a way costs. Left out: all of them. */ counts?: (room: string) => boolean;
  /** Nobody sets foot in these. */ shut?: (room: string) => boolean;
  /** Metres between two places that are told apart. */ cell?: number; /** Directions. */ ways?: number;
  /** Enough when one of these is reached. */ until?: (room: string) => boolean;
  /** Something that has happened already: water that has run off, and the deeps that go with it. */ done?: ReadonlySet<string>;
  /** Stop after so many places. */ most?: number;
}
/** What dashes there are, each length once. */
export const DASHES = [...new Map(Object.values(ABILITIES).flatMap((a) => a.effects.flatMap((e) => (e.t === 'dash' ? [{ distance: e.distance, seconds: e.seconds, hop: e.hop }] : []))).map((d) => [`${d.distance}:${d.hop}`, d])).values()].sort((a, b) => b.distance - a.distance);
/** The longest flat one, the longest with a hop: whoever has a shorter one gets nowhere they do not. */
const FLAT = DASHES.filter((d) => d.hop < 1)[0]!, HOPS = DASHES.filter((d) => d.hop >= 1).filter((d, _, all) => !all.some((o) => o !== d && o.distance >= d.distance && o.hop >= d.hop));

export function tread(written: DungeonDef, o: FeetOptions = {}): Tread {
  const def = playedOf(written), g = groundFor(def), open = o.open ?? new Set(def.gates.filter((q) => q.open).map((q) => q.id)), world: CollisionWorld = dungeonWorld(def, open), cell = o.cell ?? 1.5, ways = o.ways ?? 12, done = o.done ?? new Set<string>();
  const deeps = (def.deeps ?? []).filter((d) => !(d.until && done.has(d.until)) && (d.ms ?? 0) < 2000), counts = o.counts ?? ((): boolean => true), roomAt = (m: MoveState): string => g.roomAt(m.x, m.z)?.id ?? '';
  const sunk = (m: MoveState): boolean => deeps.some((d) => m.y < d.y && (d.shapes ? d.shapes.some((s) => inConvex(s, trueX(m.x), m.z)) : !g.inside(m.x, m.z)));
  const stands: (Stand & { m: MoveState })[] = [], best = new Map<string, number>(), heap: { cost: number; i: number }[] = [];
  const push = (cost: number, i: number): void => { heap.push({ cost, i }); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p]!.cost <= heap[k]!.cost) break; [heap[p], heap[k]] = [heap[k]!, heap[p]!]; k = p; } };
  const pop = (): { cost: number; i: number } => { const top = heap[0]!, last = heap.pop()!; if (heap.length) { heap[0] = last; let k = 0; for (;;) { const a = 2 * k + 1, b = a + 1; let c = k; if (a < heap.length && heap[a]!.cost < heap[c]!.cost) c = a; if (b < heap.length && heap[b]!.cost < heap[c]!.cost) c = b; if (c === k) break; [heap[c], heap[k]] = [heap[k]!, heap[c]!]; k = c; } } return top; };
  const keyOf = (m: MoveState): string => `${sheetOf(m.x)} ${Math.round(trueX(m.x) / cell)} ${Math.round(m.z / cell)} ${Math.round(m.y / 1.2)}`;
  const set = (m: MoveState, cost: number, from: number, how: string): void => {
    const room = roomAt(m), k = keyOf(m); if (!room || o.shut?.(room) || sunk(m)) return; const was = best.get(k); if (was !== undefined && was <= cost + 0.01) return;
    best.set(k, cost); stands.push({ x: trueX(m.x), y: m.y, z: m.z, room, cost, from, how, m: copyMoveState(m, createMoveState(m.x, m.z, 0, world)) }); push(cost, stands.length - 1);
  };
  const start = o.from ?? def.checkpoints[0]!; set(createMoveState('tier' in start ? placed(def, start) : start.x, start.z, 0, world), 0, -1, 'begins');
  const cmd = { seq: 0, mx: 0, mz: 0, yaw: 0, jump: false }, m = createMoveState(0, 0, 0, world); let found = false;
  /** Goes on in one direction until he stands (or for so long), and from high up tries the other directions as well. */
  const fly = (s: MoveState, dx: number, dz: number, cost0: number, from: number, how: string, dashAt: number, steps: number, turns: boolean): void => {
    let px = s.x, pz = s.z, cost = cost0; const dt = INPUT_DT;
    for (let i = 0; i < steps; i++) {
      cmd.seq++; cmd.mx = dx; cmd.mz = dz; cmd.jump = false; if (i === dashAt) startDash(s, dx, dz, FLAT.distance, FLAT.seconds, FLAT.hop);
      stepMovement(s, cmd, PLAYER_SPEED, world); const room = roomAt(s); if (room && counts(room)) cost += Math.hypot(trueX(s.x) - trueX(px), s.z - pz); px = s.x; pz = s.z;
      if (s.y < -60 || (i % 6 === 0 && sunk(s))) return;
      if (s.grounded && s.dashT <= 0 && i > 2) { if (i % 12 === 0 || i === steps - 1 || how !== 'runs') set(s, cost, from, how); if (how !== 'runs') return; }
      // Falling, and still a good way up: he looks about for a better place.
      if (turns && !s.grounded && i === 26 && s.y - world.height(s.x, s.z) > 5) for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; for (const at of [-1, 4]) fly(copyMoveState(s, createMoveState(s.x, s.z, 0, world)), Math.sin(a), Math.cos(a), cost, from, `${how}, steers${at > 0 ? ' and dashes' : ''}`, at, 300, false); }
    }
    void dt;
  };
  while (heap.length && !found && stands.length < (o.most ?? 200_000)) {
    const { cost, i } = pop(), s = stands[i]!; if (best.get(keyOf(s.m))! < cost - 0.01) continue; if (o.until?.(s.room)) { found = true; break; }
    for (let k = 0; k < ways; k++) {
      const a = ((k + (i % 2) / 2) / ways) * Math.PI * 2, dx = Math.sin(a), dz = Math.cos(a), again = (): MoveState => copyMoveState(s.m, m);
      fly(again(), dx, dz, cost, i, 'runs', -1, 25, true);
      const j = again(); cmd.mx = dx; cmd.mz = dz; cmd.jump = true; stepMovement(j, cmd, PLAYER_SPEED, world); const up = copyMoveState(j, createMoveState(j.x, j.z, 0, world)); fly(j, dx, dz, cost, i, 'jumps', -1, 300, true); fly(up, dx, dz, cost, i, 'jumps and dashes', 14, 300, false);
      const h = again(); startDash(h, dx, dz, FLAT.distance, FLAT.seconds, FLAT.hop); fly(h, dx, dz, cost, i, 'dashes', -1, 300, false);
      for (const d of HOPS) { const q = again(); startDash(q, dx, dz, d.distance, d.seconds, d.hop); fly(q, dx, dz, cost, i, 'leaps', -1, 300, false); }
    }
  }
  return { stands, first: (room) => stands.reduce<Stand | null>((b, s) => (s.room === room && (!b || s.cost < b.cost) ? s : b), null), way: (s) => { const out: Stand[] = [s]; for (let q = s; q.from >= 0;) { q = stands[q.from]!; out.unshift(q); } return out; } };
}
