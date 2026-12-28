import { benchSpot } from '../gear/bench.ts';
import { WORK_FOR } from './board.ts';
import { FRONT_PLAN } from '../plan.ts';
import { whereIs } from '../paths.ts';
import type { NodeDef, NodeId } from '../types.ts';
import type { TaleDef, TaleGoal } from '../../realm/tale.ts';
import { enderOf, goalCountOf } from '../../realm/tale.ts';
import type { ClassId } from '../../data/types.ts';
import type { WarGoal } from './terms.ts';
import { isThere } from './people.ts';
import { isHeld, standOf, type FrontNow } from './view.ts';

/** What the war has to do with quests: when one is told, what the land itself has already done of it, and when it is over. Pure: it is told how things stand. */
type Is = (id: string) => boolean;
type War = TaleGoal & WarGoal;
const NODES = FRONT_PLAN.nodes, IDS: readonly NodeId[] = NODES.map((n) => n.id), nodeDef = (id: NodeId): NodeDef => NODES.find((n) => n.id === id)!;

/** It could be told right now, as far as the war goes: the node stands as it should, and whoever has it is there. */
export function isOpen(t: TaleDef, v: FrontNow): boolean {
  const f = t.front!;
  return f.open.includes(standOf(v.nodes[f.node])) && isThere(t.giver, v) && (f.board === undefined || (WORK_FOR[f.board]?.(f.node, v) ?? false));
}
/** Its turn has come. What came before it is behind him, or the war has gone on without it: nobody is asked to break a camp in the middle of our tents. */
export function isTold(t: TaleDef, v: FrontNow, find: (id: string) => TaleDef | undefined, done: Is, has: Is): boolean {
  const behind = (id: string): boolean => { const a = find(id); return !a || done(id) || (!has(id) && !isOpen(a, v) && a.after.every(behind)); };
  return isOpen(t, v) && t.after.every(behind);
}

/** How much of this goal is done because the land is as it is, by whoever's hand. */
export function shownBy(g: War, v: FrontNow): number {
  const all = goalCountOf(g), n = g.node ? v.nodes[g.node] : null;
  if (!n) return 0;
  const s = standOf(n);
  switch (g.act) {
    case 'camp': return s === 'theirs' ? Math.min(all, n.camps.filter((m) => m <= 0).length) : all;
    case 'captain': return s === 'theirs' ? 0 : all;
    case 'held': return n.phase === 'enemy' || (n.phase === 'contested' && !n.keeping) ? 0 : all;
    case 'load': return s === 'front' || s === 'peace' || (n.load !== undefined && n.load.convoy !== null) ? all : 0;
    case 'walk': case 'ours': return s === 'front' || s === 'peace' ? all : 0;
    case 'plot': return g.plot && (n.plots[g.plot] ?? 0) >= 1 ? all : 0;
    default: return 0;
  }
}
/** It is taken from him, and paid: the war has gone where it can no longer be done, or nobody is left to hear of it. */
export function isOver(t: TaleDef, ready: boolean, v: FrontNow, c: ClassId): boolean {
  const f = t.front;
  if (!f) return false;
  if (ready) return !isThere(enderOf(t, c), v);
  return f.keep !== undefined && !f.keep.includes(standOf(v.nodes[f.node]));
}

/** Where one has to go for it, as things stand. Null: there is no such place just now. */
export function placeOfWar(g: War, v: FrontNow, from: { x: number; z: number }): { x: number; z: number; r: number } | null {
  const at = (p: { x: number; z: number }, r: number): { x: number; z: number; r: number } => ({ x: Math.round(p.x), z: Math.round(p.z), r }), far = (p: { x: number; z: number }): number => Math.hypot(p.x - from.x, p.z - from.z);
  const id = g.node, d = id ? nodeDef(id) : null, n = id ? v.nodes[id] : null;
  switch (g.act) {
    case 'camp': { const up = d!.camps.filter((_, i) => n!.camps[i]! > 0); const c = (up.length ? up : d!.camps).reduce((a, b) => (far(b) < far(a) ? b : a)); return at(c, 26); }
    case 'captain': return n!.cap === 'out' || !n!.camps.some((m) => m > 0) ? at(d!.captain, 14) : placeOfWar({ ...g, act: 'camp' }, v, from);
    case 'held': return standOf(n!) === 'theirs' ? placeOfWar({ ...g, act: 'captain' }, v, from) : at(d!.banner, 6);
    case 'load': { const yard = n?.load?.from ?? null; return yard ? at(nodeDef(yard).yard, 9) : standOf(n!) === 'theirs' ? placeOfWar({ ...g, act: 'captain' }, v, from) : at(d!.banner, 8); }
    case 'walk': {
      const mine = v.convoys.filter((c) => c.ours && (!id || c.via.at(-1) === id));
      if (mine.length) { const near = mine.map((c) => whereIs(FRONT_PLAN, c)).reduce((a, b) => (far(b) < far(a) ? b : a)); return { x: Math.round(near.x / 4) * 4, z: Math.round(near.z / 4) * 4, r: 12 }; }
      if (id) return n!.load ? at(n!.load.convoy === null ? nodeDef(n!.load.from).yard : d!.yard, 12) : placeOfWar({ ...g, act: 'held' }, v, from);
      const yards = IDS.filter((o) => isHeld(v, o)).map((o) => nodeDef(o).yard); return at(yards.reduce((a, b) => (far(b) < far(a) ? b : a)), 14);
    }
    case 'raid': { const theirs = v.convoys.filter((c) => c.hostile || c.beset); if (!theirs.length) return null; const p = theirs.map((c) => whereIs(FRONT_PLAN, c)).reduce((a, b) => (far(b) < far(a) ? b : a)); return { x: Math.round(p.x / 4) * 4, z: Math.round(p.z / 4) * 4, r: 14 }; }
    case 'plot': return at(d!.plots.find((p) => p.kind === g.plot) ?? d!, 9);
    case 'ours': return at(d!.yard, 14);
    case 'made': { const all = [...NODES.flatMap((n) => (isHeld(v, n.id) ? benchSpot(n) ?? [] : [])), ...IDS.filter((o) => isHeld(v, o) && (v.nodes[o].plots.workshop ?? 0) >= 1).map((o) => nodeDef(o).plots.find((p) => p.kind === 'workshop')!)]; return at(all.reduce((a, b) => (far(b) < far(a) ? b : a)), 3); }
  }
}
