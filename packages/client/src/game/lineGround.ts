import { CELL_M, type Structure } from '@frontier/shared';
import { FRONT_PLAN, LINE_DEEP_M, borderOf, standsOf, stretchOf, stretchesIn, viewKey, viewOfWire, worksBuilt, worksOf, type BorderId, type LineView, type NodeId, type Stretch, type StretchId, type WireLine } from '@frontier/shared/frontline';
import { landBuilt } from './landCollision.ts';

/**
 * The lines that stand somewhere, as something to walk about in and to look at: the server says whose they are, how far they have dug and what has
 * happened to them, and the rest follows on both sides from the same rules (shared/src/frontline/line). One for the whole session, like frontGround.
 */
const SIGHT_M = 200, GONE_M = 440;
type View = LineView & { held: NodeId };
let now = new Map<BorderId, WireLine>(); const built = new Map<StretchId, string>(), watching = new Set<(x: number, z: number, r: number) => void>();
const viewOf = (s: Stretch): View | null => { const l = now.get(s.border); return l ? { held: l.held, ...viewOfWire(l, s.n) } : null; };
const keyOf = (v: View | null): string => (v ? `${v.held}${viewKey(v)}` : '');
function build(s: Stretch): void { const v = viewOf(s); if (v) built.set(s.id, keyOf(v)); else built.delete(s.id); landBuilt(`line:${s.id}`, v ? worksBuilt(worksOf(s, v.held), v) : null); }
const NOTHING: readonly Structure[] = [];
/** Of one state of one stretch: what stands in which cell. */
const sorted = new Map<string, Map<number, Structure[]>>(), cellOf = (v: number): number => Math.floor(v / CELL_M), cellKey = (cx: number, cz: number): number => (cx + 4096) * 8192 + cz + 4096;
function cellsOf(s: Stretch, v: View): Map<number, Structure[]> {
  const key = `${s.id}${keyOf(v)}`; let m = sorted.get(key); if (m) return m;
  m = new Map(); for (const q of standsOf(worksOf(s, v.held), v)) { const k = cellKey(cellOf(q.x), cellOf(q.z)), l = m.get(k); if (l) l.push(q); else m.set(k, [q]); }
  if (sorted.size > 120) sorted.delete(sorted.keys().next().value!); sorted.set(key, m); return m;
}
export const lineGround = {
  set(list: readonly WireLine[]): void {
    const was = now, ids = new Set([...was.keys(), ...list.map((l) => l.id)]), before = new Map<Stretch, string>(); for (const id of ids) for (const s of borderOf(FRONT_PLAN, id)?.stretches ?? []) before.set(s, keyOf(viewOf(s)));
    now = new Map(list.map((l) => [l.id, l]));
    for (const [s, key] of before) { if (keyOf(viewOf(s)) === key) continue; if (built.has(s.id)) build(s); for (const w of watching) w(s.x, s.z, s.r + LINE_DEEP_M); }
  },
  /** Once per frame: at most one of them is laid out. */
  work(x: number, z: number): void {
    for (let cx = cellOf(x - SIGHT_M); cx <= cellOf(x + SIGHT_M); cx++) for (let cz = cellOf(z - SIGHT_M); cz <= cellOf(z + SIGHT_M); cz++) for (const s of stretchesIn(FRONT_PLAN, cx, cz)) if (!built.has(s.id) && viewOf(s)) { build(s); return; }
    if (Math.random() < 0.01) for (const id of built.keys()) { const s = stretchOf(FRONT_PLAN, id); if (s && Math.hypot(s.x - x, s.z - z) < s.r + GONE_M) continue; built.delete(id); landBuilt(`line:${id}`, null); }
  },
  list: (): Iterable<WireLine> => now.values(), view: viewOf,
  cell(cx: number, cz: number): readonly Structure[] { const l = stretchesIn(FRONT_PLAN, cx, cz); if (!l.length || !now.size) return NOTHING; const out: Structure[] = []; for (const s of l) { const v = viewOf(s); if (v) out.push(...(cellsOf(s, v).get(cellKey(cx, cz)) ?? [])); } return out; },
  clears(cx: number, cz: number): readonly { x: number; z: number; r: number }[] { return stretchesIn(FRONT_PLAN, cx, cz).flatMap((s) => { const v = viewOf(s); return v ? worksOf(s, v.held).clears.filter((c) => Math.abs(c.x - (cx + 0.5) * CELL_M) < CELL_M / 2 + c.r && Math.abs(c.z - (cz + 0.5) * CELL_M) < CELL_M / 2 + c.r) : []; }); },
  watch(fn: (x: number, z: number, r: number) => void): () => void { watching.add(fn); return () => { watching.delete(fn); }; },
};
