import { FRONT_PLAN, HAUNTS, type NodeId, type WireNode, type WirePicket } from '@frontier/shared/frontline';
import type { Ground } from '../logic/route/search.ts';

/**
 * The arrow and their places. A road runs from place to place, and whoever followed it to a quest behind the front was led through every checkpoint and through the middle of a village
 * full of soldiers. Here is what the map by which the arrow finds its way (logic/route/search.ts) cannot know: which places are theirs just now, which checkpoints are manned, and
 * where they stand about in the open. It leads round them, unless one is sent there.
 */
interface Front { readonly nodes: { get(id: NodeId): Pick<WireNode, 'phase'> | undefined }; readonly pickets?: { get(id: string): Pick<WirePicket, 'by'> | undefined } | undefined }
/** Metres beyond the edge within which somebody would come: of a place, of a checkpoint, of a camp in the open. */
const PLACE_M = 20, PICKET_M = 40, HAUNT_M = 6;
/** What a metre in there costs more, in eighths of a metre of road: a road through the middle of a garrison is no road at all; past a lumber yard one gets, but the long way round it is short. */
const GARRISON = 70, CAMP = 24;
/** Off the roads there is a beast every twenty metres, and on them none: so much more a metre of meadow costs here than in the first world. */
export const WILDER = 4;

export interface Avoid { /** Writes it down, if anything is another way round than it was. True: every way has to be looked for again. */ tell(front: Front | null): boolean }
export function createAvoid(g: Ground): Avoid {
  const at = new Uint8Array(g.w * g.h); let was = '';
  const all = [
    ...FRONT_PLAN.nodes.map((n) => ({ x: n.x, z: n.z, r: n.r + PLACE_M, more: GARRISON, theirs: (f: Front) => f.nodes.get(n.id)?.phase === 'enemy' })),
    ...(FRONT_PLAN.pickets ?? []).map((q) => ({ x: q.x, z: q.z, r: q.r + PICKET_M, more: GARRISON, theirs: (f: Front) => { const by = f.pickets?.get(q.id)?.by; return by === 'them' || by === 'line'; } })),
    ...HAUNTS.map((h) => ({ x: h.x, z: h.z, r: h.r + HAUNT_M, more: CAMP, theirs: () => true })),
  ];
  g.danger = { at, more: Uint8Array.from([0, ...all.map((o) => o.more)]) };
  return {
    tell(front) {
      if (!front) return false; const now = all.map((o) => (o.theirs(front) ? '1' : '0')).join(''); if (now === was) return false; was = now; at.fill(0);
      all.forEach((o, n) => {
        if (now[n] !== '1') return; const i0 = Math.max(0, Math.floor((o.x - o.r - g.x) / g.cell)), i1 = Math.min(g.w - 1, Math.floor((o.x + o.r - g.x) / g.cell)), k0 = Math.max(0, Math.floor((o.z - o.r - g.z) / g.cell)), k1 = Math.min(g.h - 1, Math.floor((o.z + o.r - g.z) / g.cell));
        for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) if ((g.x + (i + 0.5) * g.cell - o.x) ** 2 + (g.z + (k + 0.5) * g.cell - o.z) ** 2 < o.r * o.r) at[k * g.w + i] = n + 1;
      });
      return true;
    },
  };
}
