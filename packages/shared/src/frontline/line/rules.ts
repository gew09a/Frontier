import type { FrontPlan, NodeId } from '../types.ts';
import { bordersOf, borderOf, stretchOf, TRACE_M, type Stretch } from './borders.ts';
import { LINE } from './tuning.ts';
import type { BorderId, FrontState, LineState, StretchId, StretchLook, StretchState, WireLine } from './types.ts';
import { distance, holds, outside, type Phases } from './whose.ts';
import { worksOf, type LineView, type SquadId } from './works.ts';

/** How it goes with the line, by numbers. Pure: what comes back is a new state, or the same one if nothing has happened. */
export const NO_LINE: LineState = { fronts: {}, stretches: {}, ruins: {} };
const NONE: ReadonlySet<StretchId> = new Set(), EVER = LINE.dug.at(-1)!;
/** Which of the two holds it against us; null: no line of theirs runs here. */
export function lineHolder(out: (id: NodeId) => boolean, a: NodeId, b: NodeId): NodeId | null { const x = out(a), y = out(b); return x === y ? null : x ? b : a; }

/** Read out of a saved game, or anything else: what is not as it should be is left out, and the war goes on without it. */
export function lineFrom(plan: FrontPlan, v: unknown): LineState {
  if (typeof v !== 'object' || v === null) return NO_LINE; const s = v as Partial<LineState>, isN = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
  const kept = <T>(m: unknown, ok: (id: string, q: T) => boolean): Record<string, T> => Object.fromEntries(Object.entries((m ?? {}) as Record<string, T>).filter(([id, q]) => typeof q === 'object' && q !== null && ok(id, q)));
  const known = (id: string, held: unknown): boolean => { const b = borderOf(plan, id as BorderId); return b !== undefined && (held === b.a || held === b.b); };
  return { fronts: kept<FrontState>(s.fronts, (id, q) => known(id, q.held) && isN(q.at)), stretches: kept<StretchState>(s.stretches, (id, q) => stretchOf(plan, id as StretchId) !== undefined && Array.isArray(q.fallen) && isN(q.hitAt) && (q.openUntil === null || isN(q.openUntil))), ruins: kept(s.ruins, (id, q: { held: NodeId; until: number }) => known(id, q.held) && isN(q.until)) } as LineState;
}

/** Once a second. `fresh`: nothing was ever written down of it: the war begins, or it is older than the line, and what runs there has always stood there. `there`: stretches at which somebody of ours is. `kept`: roads that lead to a camp of ours before one of their places: once open they stay so as long as the camp does, and the usual time after it. */
export function tendLine(plan: FrontPlan, of: Phases, was: LineState | undefined, now: number, there: ReadonlySet<StretchId>, kept: ReadonlySet<StretchId> = NONE): LineState {
  const s = was ?? NO_LINE, fronts: Record<BorderId, FrontState> = {}, ruins = { ...s.ruins }; let moved = false, stretches = s.stretches; const out = outside(plan, of);
  const drop = (id: BorderId): void => { const keep = Object.entries(stretches).filter(([k]) => !k.startsWith(`${id}/`)); if (keep.length < Object.keys(stretches).length) stretches = Object.fromEntries(keep); };
  for (const b of bordersOf(plan)) {
    if (!b.stretches.length) continue; // Rock and water: nobody has to hold that.
    const held = lineHolder(out, b.a, b.b), f = s.fronts[b.id];
    if (f && f.held === held) { fronts[b.id] = f; continue; }
    if (!f && !held) continue;
    moved = true;
    // Where we put up a line of our own in the same place (ours.ts) theirs is cleared away for it.
    if (f) { if (holds(of(b.a)) === holds(of(b.b))) ruins[b.id] = { held: f.held, until: now + LINE.ruin }; else delete ruins[b.id]; drop(b.id); }
    if (held) { fronts[b.id] = { held, at: was ? now : now - EVER }; drop(b.id); if (ruins[b.id]?.held === held) delete ruins[b.id]; }
  }
  for (const [id, r] of Object.entries(ruins) as [BorderId, { until: number }][]) if (r.until <= now) { delete ruins[id]; moved = true; }
  let next: Record<StretchId, StretchState> | null = null;
  for (const id of kept) { const q = stretches[id]; if (q?.openUntil != null && q.openUntil < now + LINE.open / 2) { next ??= { ...stretches }; next[id] = { ...q, openUntil: now + LINE.open }; } }
  for (const [id, q] of Object.entries(next ?? stretches) as [StretchId, StretchState][]) if (!there.has(id) && now >= (q.openUntil ?? q.hitAt + LINE.calm)) { next ??= { ...stretches }; delete next[id]; }
  return was && !moved && !next ? was : { fronts, ruins, stretches: next ?? stretches };
}
export const stepAt = (f: FrontState, now: number): number => { let k = 0; while (k < LINE.dug.length - 1 && now - f.at >= LINE.dug[k + 1]!) k++; return k; };
/** Whose works stand along a border just now, how far, and what of them. Null: nothing of the kind. */
export function viewAt(s: LineState, st: Pick<Stretch, 'id' | 'border'>, now: number): (LineView & { held: NodeId }) | null {
  const f = s.fronts[st.border]; if (f) return { held: f.held, step: stepAt(f, now), look: stretchLook(s.stretches[st.id]) };
  const r = s.ruins[st.border]; return r ? { held: r.held, step: 4, look: 'ruin' } : null;
}
export const stretchLook = (q: StretchState | undefined): StretchLook => (!q ? 'whole' : q.openUntil === null ? (q.out !== undefined ? 'sally' : 'whole') : q.burnt ? 'burnt' : 'open');
/**
 * One of them has fallen. When the last of those before the gate is down it opens, and those behind it come out (`sally`); when the last of these is
 * down as well one gets through (`through`).
 */
export function fallen(plan: FrontPlan, s: LineState, id: StretchId, man: number, now: number): { line: LineState; sally: boolean; through: boolean } {
  const nothing = { line: s, sally: false, through: false }, st = stretchOf(plan, id), f = st && s.fronts[st.border]; if (!st || !f) return nothing;
  const q = s.stretches[id] ?? { fallen: [], hitAt: now, openUntil: null }; if (q.fallen.includes(man)) return nothing;
  const list = [...q.fallen, man], step = stepAt(f, now), { posts } = worksOf(st, f.held), gone = (squad: SquadId): boolean => posts.every((p) => p.squad !== squad || p.from > step || step > (p.to ?? 4) || list.includes(p.man));
  const shut = q.openUntil === null, sally = shut && q.out === undefined && gone('gate'), through = shut && (sally || q.out !== undefined) && gone('back');
  return { line: { ...s, stretches: { ...s.stretches, [id]: { ...q, fallen: list, hitAt: now, openUntil: through ? now + LINE.open : q.openUntil, ...(sally ? { out: now } : {}) } } }, sally: sally && !through, through };
}
/** Somebody has set the works on fire: it takes them longer to come back. */
export function burn(s: LineState, id: StretchId, now: number): LineState { const q = s.stretches[id]; return !q || q.openUntil === null || q.burnt ? s : { ...s, stretches: { ...s.stretches, [id]: { ...q, openUntil: now + LINE.burnt, burnt: true } } }; }

export function wireLines(plan: FrontPlan, s: LineState, now: number): WireLine[] {
  const open = new Map<string, [number, 'sally' | 'open' | 'burnt'][]>();
  for (const [id, q] of Object.entries(s.stretches) as [StretchId, StretchState][]) { const look = stretchLook(q); if (look === 'whole' || look === 'ruin') continue; const i = id.lastIndexOf('/'), b = id.slice(0, i), l = open.get(b); if (l) l.push([Number(id.slice(i + 1)), look]); else open.set(b, [[Number(id.slice(i + 1)), look]]); }
  return [...(Object.entries(s.fronts) as [BorderId, FrontState][]).map(([id, f]): WireLine => ({ id, held: f.held, step: stepAt(f, now), ...(open.has(id) ? { open: open.get(id)! } : {}) })), ...(Object.entries(s.ruins) as [BorderId, { held: NodeId }][]).filter(([id]) => !s.fronts[id]).map(([id, r]): WireLine => ({ id, held: r.held, step: 4, ruin: true }))];
}
/** The stretch with the road between two places, if a line can stand there; and whether one gets through on it, because nobody holds it or somebody has broken it. */
export const roadStretch = (plan: FrontPlan, a: NodeId, b: NodeId): Stretch | undefined => (borderOf(plan, `${a}|${b}`) ?? borderOf(plan, `${b}|${a}`))?.stretches.find((s) => s.road);
export function wayOpen(plan: FrontPlan, s: LineState | undefined, a: NodeId, b: NodeId): boolean { const st = roadStretch(plan, a, b); if (!s || !st || !s.fronts[st.border]) return true; const look = stretchLook(s.stretches[st.id]); return look === 'open' || look === 'burnt'; }
/** What the page makes of that, for one stretch. */
export const viewOfWire = (l: WireLine, n: number): LineView => ({ step: l.step, look: l.ruin ? 'ruin' : l.open?.find(([k]) => k === n)?.[1] ?? 'whole' });

/** A line of theirs that is manned runs within `m` metres of there: whoever else puts men or tents there leaves it to them. */
export function lineNear(plan: FrontPlan, s: LineState | undefined, x: number, z: number, m: number): boolean {
  if (s) for (const id of Object.keys(s.fronts) as BorderId[]) for (const q of borderOf(plan, id)?.stretches ?? []) if (distance(q, { x, z }) < q.r + m && q.points.some((p, i) => i % 3 === 0 && distance(p, { x, z }) < m + TRACE_M)) return true;
  return false;
}
