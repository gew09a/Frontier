import { CELL_M, type Structure } from '@frontier/shared';
import { FRONT_PLAN, LINE_DEEP_M, borderOf, holds, nodeOf, oursAt, ourWorks, roundsOf, spotsOf, standsOf, stretchOf, stretchesIn, viewKey, viewOfWire, worksBuilt, worksOf, builtOf, type BorderId, type LineView, type NodeId, type OurWork, type Phases, type Stretch, type StretchId, type WireLine } from '@frontier/shared/frontline';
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
// ── And ours ────────────────────────────────────────────────────────────────────
/** What of ours stands along the borders, by its name: who has which place says it all. */
let ours = new Map<string, OurWork>(); const oursBuilt = new Set<string>(), POST_FAR_M = 130, nameOf = (w: OurWork): string => `ours:${w.stretch.id}:${w.of}:${w.kind}`;
function buildOurs(name: string): void { const w = ours.get(name), o = w && ourWorks(w); if (o) oursBuilt.add(name); else oursBuilt.delete(name); landBuilt(name, o ? builtOf(o.structures, o.clears) : null); }
const inCell = (cx: number, cz: number, q: { x: number; z: number }, r = 0): boolean => Math.abs(q.x - (cx + 0.5) * CELL_M) <= CELL_M / 2 + r && Math.abs(q.z - (cz + 0.5) * CELL_M) <= CELL_M / 2 + r;
const nearCell = (cx: number, cz: number): OurWork[] => { const out: OurWork[] = []; for (const w of ours.values()) if (Math.hypot(w.stretch.x - (cx + 0.5) * CELL_M, w.stretch.z - (cz + 0.5) * CELL_M) < w.stretch.r + POST_FAR_M + CELL_M) out.push(w); return out; };

// ── And what lies about where people work ─────────────────────────────────────────
const SPOTS_M = 1200; let sides = new Map<NodeId, 'ours' | 'theirs'>(); const spotsBuilt = new Set<NodeId>();
function buildSpots(id: NodeId): void { const side = sides.get(id); if (!side) return; spotsBuilt.add(id); const q = spotsOf(FRONT_PLAN, id, side); landBuilt(`spots:${id}`, builtOf(q.structures, q.clears)); }
const reachOf = (id: NodeId): number => nodeOf(FRONT_PLAN, id).r + 620, placesNear = (cx: number, cz: number): NodeId[] => { const out: NodeId[] = []; for (const id of sides.keys()) { const d = nodeOf(FRONT_PLAN, id); if (Math.hypot(d.x - (cx + 0.5) * CELL_M, d.z - (cz + 0.5) * CELL_M) < reachOf(id)) out.push(id); } return out; };

export const lineGround = {
  /** Who has which place, as the server last said. */
  places(of: Phases): void {
    const whose = new Map(FRONT_PLAN.nodes.map((d) => [d.id, d.ring === 0 || holds(of(d.id)) ? 'ours' as const : 'theirs' as const])), before = sides; sides = whose;
    for (const [id, side] of whose) if (before.get(id) !== side) { if (spotsBuilt.has(id)) buildSpots(id); for (const r of roundsOf(FRONT_PLAN, id)) if (before.size && (r.kind === 'gang' || r.kind === 'watch')) for (const tell of watching) tell(r.path[0]!.x, r.path[0]!.z, 14); }
    const next = new Map(oursAt(FRONT_PLAN, of).map((w) => [nameOf(w), w])), was = ours; if (next.size === was.size && [...next.keys()].every((k) => was.has(k))) return; ours = next;
    for (const [k, w] of [...was, ...next]) { if (was.has(k) === next.has(k)) continue; if (oursBuilt.has(k)) buildOurs(k); for (const tell of watching) tell(w.stretch.x, w.stretch.z, w.stretch.r + POST_FAR_M); }
  },
  set(list: readonly WireLine[]): void {
    const was = now, ids = new Set([...was.keys(), ...list.map((l) => l.id)]), before = new Map<Stretch, string>(); for (const id of ids) for (const s of borderOf(FRONT_PLAN, id)?.stretches ?? []) before.set(s, keyOf(viewOf(s)));
    now = new Map(list.map((l) => [l.id, l]));
    for (const [s, key] of before) { if (keyOf(viewOf(s)) === key) continue; if (built.has(s.id)) build(s); for (const w of watching) w(s.x, s.z, s.r + LINE_DEEP_M); }
  },
  /** Once per frame: at most one of them is laid out. */
  work(x: number, z: number): void {
    for (let cx = cellOf(x - SIGHT_M); cx <= cellOf(x + SIGHT_M); cx++) for (let cz = cellOf(z - SIGHT_M); cz <= cellOf(z + SIGHT_M); cz++) for (const s of stretchesIn(FRONT_PLAN, cx, cz)) if (!built.has(s.id) && viewOf(s)) { build(s); return; }
    for (const [name, w] of ours) if (!oursBuilt.has(name) && Math.hypot(w.stretch.x - x, w.stretch.z - z) < SIGHT_M + w.stretch.r + POST_FAR_M / 2) { buildOurs(name); return; }
    for (const id of sides.keys()) if (!spotsBuilt.has(id)) { const d = nodeOf(FRONT_PLAN, id); if (Math.hypot(d.x - x, d.z - z) < SPOTS_M) { buildSpots(id); return; } }
    if (Math.random() < 0.01) for (const id of built.keys()) { const s = stretchOf(FRONT_PLAN, id); if (s && Math.hypot(s.x - x, s.z - z) < s.r + GONE_M) continue; built.delete(id); landBuilt(`line:${id}`, null); }
  },
  list: (): Iterable<WireLine> => now.values(), view: viewOf,
  cell(cx: number, cz: number): readonly Structure[] { const l = stretchesIn(FRONT_PLAN, cx, cz), mine = nearCell(cx, cz), out: Structure[] = [...mine.flatMap((w) => ourWorks(w).structures), ...placesNear(cx, cz).flatMap((id) => spotsOf(FRONT_PLAN, id, sides.get(id)!).structures)].filter((q) => inCell(cx, cz, q)); if (!l.length) return out.length ? out : NOTHING; for (const s of l) { const v = viewOf(s); if (v) out.push(...(cellsOf(s, v).get(cellKey(cx, cz)) ?? [])); } return out; },
  clears(cx: number, cz: number): readonly { x: number; z: number; r: number }[] { return [...nearCell(cx, cz).flatMap((w) => ourWorks(w).clears), ...placesNear(cx, cz).flatMap((id) => spotsOf(FRONT_PLAN, id, sides.get(id)!).clears), ...stretchesIn(FRONT_PLAN, cx, cz).flatMap((s) => { const v = viewOf(s); return v ? worksOf(s, v.held).clears : []; })].filter((c) => inCell(cx, cz, c, c.r)); },
  watch(fn: (x: number, z: number, r: number) => void): () => void { watching.add(fn); return () => { watching.delete(fn); }; },
};
