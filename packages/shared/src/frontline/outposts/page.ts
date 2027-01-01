import { holds, type Phases } from '../line/whose.ts';
import { homeOf } from '../theatre.ts';
import type { FrontPlan, NodeId } from '../types.ts';
import { layNow, type Front } from './ask.ts';
import { netOf } from './net.ts';
import { reachOf } from './pace.ts';
import type { OutpostsWar, OutpostWar, Places } from './state.ts';
import type { OutpostId } from './types.ts';
import { squareOf, type WireOutpost } from './wire.ts';

/** The front as a page knows it, out of what the server says: enough to ask whose ground a spot is, who is cut off there, and where the line runs (ask.ts). Only once the net has come (wire.ts, `takeNet`). */
export function pageFront(plan: FrontPlan, of: Phases, wires: ReadonlyMap<OutpostId, WireOutpost>): Front {
  const net = netOf(plan), home = homeOf(plan).id, posts: Record<OutpostId, OutpostWar> = {}, side: Places['side'] = (id: NodeId) => (id === home || holds(of(id)) || of(id)?.phase === 'staging' ? 'ours' : of(id)?.phase === 'contested' ? null : 'theirs');
  for (const s of net.sites) if (s.post) { const w = wires.get(s.post.id); posts[s.post.id] = { by: w ? w.by ?? null : 'theirs', at: 0, men: w?.men ?? 0, built: (w?.lvl ?? 0) / 4, stuff: 0, heat: 0, ...(w?.held ? { held: { by: w.held, was: null, at: 0, nextAt: 0 } } : {}) }; }
  const o: OutpostsWar = { key: net.key, posts, bands: [], ids: 0, stock: {}, lookAt: 0, pressAt: 0, turn: 'ours' };
  // What they dig in ahead of a push is a camp here as well.
  const ahead = [...wires.values()].flatMap((w) => (w.dug ? [w.id] : [])); if (ahead.length) o.pushes = [{ id: 0, since: 0, x: 0, z: 0, tip: ahead[0]!, mass: 0, people: 0, knot: 0, force: 0, ahead, town: null }];
  return { plan, o, p: { side, men: () => 0, spare: () => 0, move: () => {}, reach: () => reachOf(plan, side, (id) => (of(id)?.rests ?? 0) > 0) } };
}
/** Whether the ground of a site is theirs, for whoever draws it. What is only held is still between the two. */
export const theirsAt = (f: Front, x: number, z: number): boolean | null => { const net = netOf(f.plan), i = squareOf(net.grid, x, z), s = i < 0 ? -1 : net.owner[i]!; return s < 0 ? null : layNow(f).side[s] === 'theirs'; };

/** The line of the front: the border between their ground and all other, wherever one can walk from the one to the other. As polylines, corner to corner of the squares; whoever draws it smooths it. */
export function frontLines(f: Front): (readonly [x: number, z: number])[][] {
  const net = netOf(f.plan), [n, x0, z0, step] = net.grid, side = layNow(f).side, foe = new Int8Array(n * n).fill(-1); for (let i = 0; i < foe.length; i++) { const s = net.owner[i]!; if (s >= 0) foe[i] = side[s] === 'theirs' ? 1 : 0; }
  // Corners of the squares, one more to a side than there are squares; from each of them where the border goes on.
  const N = n + 1, on = new Map<number, number[]>(), join = (a: number, b: number): void => { const l = on.get(a), m = on.get(b); if (l) l.push(b); else on.set(a, [b]); if (m) m.push(a); else on.set(b, [a]); };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = foe[j * n + i]!; if (a < 0) continue; if (i + 1 < n) { const b = foe[j * n + i + 1]!; if (b >= 0 && b !== a) join(j * N + i + 1, (j + 1) * N + i + 1); } if (j + 1 < n) { const b = foe[(j + 1) * n + i]!; if (b >= 0 && b !== a) join((j + 1) * N + i, (j + 1) * N + i + 1); } }
  const out: (readonly [number, number])[][] = [], at = (c: number): readonly [number, number] => [x0 + ((c % N) - 0.5) * step, z0 + (Math.floor(c / N) - 0.5) * step];
  const walk = (from: number): void => { const run = [at(from)]; for (let c = from; ;) { const l = on.get(c); if (!l?.length) break; const d = l.pop()!, back = on.get(d)!; back.splice(back.indexOf(c), 1); run.push(at(d)); c = d; } if (run.length > SHORT) out.push(run); };
  for (const [c, l] of on) if (l.length % 2 === 1) while (l.length % 2 === 1) walk(c); for (const [c, l] of on) while (l.length) walk(c);
  return out;
}
/** Nobody has to see a border of a few squares. */
const SHORT = 6;
