import { CELL_M, type Structure } from '@frontier/shared';
import { FRONT_PLAN, builtOf, hasNet, outpostNet, planOfWall, siteNo, tellWorks, wallStands, wallWorks, type WallId, type WallLevel, type WallWorks, type WireOurs } from '@frontier/shared/frontline';
import { landBuilt } from './landCollision.ts';

/** Our own line as the page has it (shared/src/frontline/outposts/ours): the server says which stretches there are and how far each of them has got; what stands there follows from their names, on both sides alike. */
const SIGHT_M = 230, GONE_M = 470;
let now = new Map<WallId, WallLevel>(); interface Laid { readonly w: WallWorks; level: WallLevel; things: readonly Structure[] }
const laid = new Map<WallId, Laid>(), watching = new Set<(x: number, z: number, r: number) => void>(), treading = new Set<() => void>(); let yards: { x: number; z: number; r: number; grade: number }[] = [];
const say = (w: WallWorks): void => { for (const tell of watching) tell(w.mid.x, w.mid.z, w.mid.r); }, tread = (): void => { yards = [...laid.values()].flatMap((l) => l.w.yards); for (const tell of treading) tell(); };
function set(id: WallId, w: WallWorks, level: WallLevel): void { const things = wallStands(w, level); laid.set(id, { w, level, things }); landBuilt(`wall:${id}`, builtOf(things, w.clears)); say(w); }
function drop(id: WallId): void { const l = laid.get(id); if (!l) return; laid.delete(id); landBuilt(`wall:${id}`, null); say(l.w); }
const over = (cx: number, cz: number, w: WallWorks): boolean => Math.hypot((cx + 0.5) * CELL_M - w.mid.x, (cz + 0.5) * CELL_M - w.mid.z) < w.mid.r + CELL_M, cellOf = (v: number): number => Math.floor(v / CELL_M);
export const oursLine = {
  take(line: WireOurs): void { now = new Map(line); tellWorks(line); for (const [id, l] of laid) { const level = now.get(id); if (level === undefined) drop(id); else if (level !== l.level) set(id, l.w, level); } },
  /** Once per frame: at most one stretch is laid out. */
  work(x: number, z: number): void {
    if (!now.size || !hasNet(FRONT_PLAN)) return; const net = outpostNet(FRONT_PLAN);
    for (const [id, level] of now) { if (laid.has(id)) continue; const p = planOfWall(net, id); if (!p || Math.hypot((p.from.x + p.to.x) / 2 - x, (p.from.z + p.to.z) / 2 - z) - Math.hypot(p.to.x - p.from.x, p.to.z - p.from.z) / 2 > SIGHT_M) continue; const w = wallWorks(net, (s) => siteNo(net, s), id); if (!w) continue; set(id, w, level); tread(); return; }
    if (Math.random() < 0.01) for (const [id, l] of laid) if (Math.hypot(l.w.mid.x - x, l.w.mid.z - z) - l.w.mid.r > GONE_M) { drop(id); tread(); return; }
  },
  cell(cx: number, cz: number): readonly Structure[] { const out: Structure[] = []; for (const l of laid.values()) if (over(cx, cz, l.w)) for (const q of l.things) if (cellOf(q.x) === cx && cellOf(q.z) === cz) out.push(q); return out; },
  clears(cx: number, cz: number): readonly { x: number; z: number; r: number }[] { const x = (cx + 0.5) * CELL_M, z = (cz + 0.5) * CELL_M; return [...laid.values()].flatMap((l) => (over(cx, cz, l.w) ? l.w.clears.filter((c) => Math.abs(c.x - x) < CELL_M / 2 + c.r && Math.abs(c.z - z) < CELL_M / 2 + c.r) : [])); },
  /** Where the ground is trodden bare. */ yards: (): readonly { x: number; z: number; r: number; grade: number }[] => yards, trodden(fn: () => void): void { treading.add(fn); },
  watch(fn: (x: number, z: number, r: number) => void): () => void { watching.add(fn); return () => { watching.delete(fn); }; },
};
