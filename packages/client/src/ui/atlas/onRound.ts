import { FRONT_PLAN, groundOf } from '@frontier/shared/frontline';
import type { FrontView } from '../../contracts.ts';
import { isOurs } from '../frontline/words.ts';
import { groundHere } from '../frontline/post.ts';
import { housesOf } from './houses.ts';

/** What the small round map has of the second world besides its ground: the houses of the places near by, and on whose ground one stands. */
type At = { readonly x: number; readonly z: number };
export function frontHouses(front: () => FrontView | null): { key(at: At, size: number): string; draw(g: CanvasRenderingContext2D, at: At, size: number): void } {
  const near = (at: At, size: number) => { const f = front(); return !f ? [] : FRONT_PLAN.nodes.flatMap((d) => { if (d.x + d.r < at.x || d.x - d.r > at.x + size || d.z + d.r < at.z || d.z - d.r > at.z + size) return []; const n = f.nodes.get(d.id), q = n && housesOf(d, n); return q ? [q] : []; }); };
  return {
    key: (at, size) => near(at, size).map((q) => q.key).join('/'),
    draw(g, at, size) { g.lineJoin = 'round'; for (const q of near(at, size)) { g.fillStyle = '#5d4330'; g.fill(q.p); g.strokeStyle = 'rgb(28 20 14 / .75)'; g.lineWidth = 0.9; g.stroke(q.p); } },
  };
}
/** Of a place that is fought over: whoever has it so far. Nobody's: '' . */
export function holderAt(f: FrontView | null, x: number, z: number): 'ours' | 'theirs' | '' { const here = groundHere(x, z); if (here) return here.side === 'held' || here.side === 'nobody' ? '' : here.side; const id = f && groundOf(FRONT_PLAN, x, z), n = id ? f.nodes.get(id) : undefined; return !n ? '' : isOurs(n) || n.phase === 'staging' ? 'ours' : 'theirs'; }
