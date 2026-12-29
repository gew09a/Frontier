import { NO_ARMOURY, betterIn, dressed, wornIn, type NodeId } from '@frontier/shared/frontline';
import { act } from './run.ts';
import type { FrontWar, Soldier } from './state.ts';

/** What the soldiers of a place wear: the best of what people have handed in for them (shared/src/frontline/gear/armoury.ts), and what a fight takes of it. */
const FROM = (f: FrontWar, s: Soldier): NodeId | null => s.node ?? (s.squad === null ? null : f.squads.get(s.squad)?.from ?? null);
/** Whoever marches with somebody has the first pick, then those at the gate. */
export function dressSoldiers(f: FrontWar, node: NodeId): void {
  const men = [...f.soldiers.values()].filter((s) => FROM(f, s) === node).sort((a, b) => Number(a.squad === null) - Number(b.squad === null)), grades = dressed(f.war.nodes[node].armoury ?? NO_ARMOURY, men.length);
  men.forEach((s, i) => { s.strong = betterIn(grades[i]!); });
  // And one sees it on them.
  let i = 0; const on = new Map(men.map((s) => [s, wornIn(grades[i++]!)])); for (const [id, s] of f.soldiers) { const w = on.get(s), e = w && f.zone.npcs.get(id); if (e && e.worn !== w) e.worn = w; }
}
/** Written down in pieces: every one of them is a save. */
const EVERY_MS = 30_000;
const fought = new WeakMap<FrontWar, Map<NodeId, { ms: number; men: Set<Soldier> }>>();
/** Once a second: who is fighting in it, and who has come. */
export function tendBarracks(f: FrontWar, ms: number): void {
  let all = fought.get(f); if (!all) fought.set(f, all = new Map());
  for (const s of f.soldiers.values()) { const id = s.foe === null ? null : FROM(f, s); if (id === null || !f.war.nodes[id].armoury) continue; let q = all.get(id); if (!q) all.set(id, q = { ms: 0, men: new Set() }); q.men.add(s); q.ms += ms; }
  for (const [id, q] of all) if (q.ms >= EVERY_MS) { act(f, { t: 'worn', node: id, men: q.men.size, ms: q.ms / q.men.size }); all.delete(id); }
  for (const id of f.sites.keys()) if (f.war.nodes[id].armoury) dressSoldiers(f, id);
}
