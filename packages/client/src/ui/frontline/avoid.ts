import { CONTINENT_CLIMB, contHeight, contRoadDistance, contRoads, wallIn } from '@frontier/shared';
import { FRONT_PLAN, HAUNTS, frontNow, hasNet, homeOf, isGone, outpostNet, outpostOf, paceWall, planOfWall, roomOf, type NodeId, type OutpostId, type PostNow, type PostSize, type WireNode, type WirePicket } from '@frontier/shared/frontline';
import { createLegs } from '../logic/route/legs.ts';
import { BARRED, type Ground, type Point } from '../logic/route/search.ts';

/**
 * The arrow and their places. A road runs from place to place, and whoever followed it to a quest behind the front was led through every post and through the middle of a village
 * full of soldiers. Here is what the map by which the arrow finds its way (logic/route/search.ts) cannot know: which places are theirs just now, where the posts and camps of their ring
 * are, where they stand about in the open, and where our own barricades run. It leads out through our gates, round their camps and through the widest gap between two small posts; where
 * there is none, through the weakest of them; and through whatever of it is ours. Unless one is sent there.
 */
interface Front { readonly nodes: { get(id: NodeId): Pick<WireNode, 'phase'> | undefined }; readonly pickets?: { get(id: string): Pick<WirePicket, 'by'> | undefined } | undefined }
/** Metres beyond the edge within which somebody would come: of a place, of a checkpoint, of a camp in the open. */
const PLACE_M = 20, PICKET_M = 40, HAUNT_M = 6, /** From the middle of one of the camps before it. */ YARD_M = 62, /** From the last house of a place. */ FENCE_M = 34;
/** Of an outpost, from its fire: so far off somebody there sees who goes by; and so much further out one had better keep if there is room. */
const SEEN_M: Readonly<Record<PostSize, number>> = { watch: 27, post: 32, camp: 46 }, WIDER_M = 18;
/** What a metre in there costs more, in eighths of a metre of road: a road through the middle of a garrison is no road at all; past a lumber yard one gets, but the long way round it is short. */
const GARRISON = 70, YARD = 220, CAMP = 24, POST: Readonly<Record<PostSize, number>> = { watch: 45, post: 80, camp: 220 }, NEAR = 24, /** Tents and fences of ours behind the barricade; who keeps to the road there is not held up. */ OURS = 48, OURS_M = 24;
/** Off the roads there is a beast every twenty metres, and on them none: so much more a metre of meadow costs here than in the first world. */
export const WILDER = 4;
/** So many metres to each side of the middle of the road our barricade has its gate, for squares as large as these. */
const GATE_M = 9;
/** So near to a post of their ring one goes past it and has to look out; so far ahead one hears of it. */
const PAST_M = 110, AHEAD_M = 900, /** Whoever is on his way home needs no such word. */ OUTWARD_M = 30;

/** From one point straight to the other, a metre at a time, it is never nearly as steep as feet can go, and nowhere a wall: there nobody gets up at a slant either (movement.ts). */
const GENTLE = CONTINENT_CLIMB * 0.8, ARM = 0.5;
const sheerAt = (x: number, z: number): boolean => Math.hypot(contHeight(x + ARM, z) - contHeight(x - ARM, z), contHeight(x, z + ARM) - contHeight(x, z - ARM)) > wallIn(x, z);
function gentle(ax: number, az: number, bx: number, bz: number): boolean { const l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(l)); let h = contHeight(ax, az); for (let i = 1; i <= n; i++) { const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n, y = contHeight(x, z); if (Math.abs(y - h) > (GENTLE * l) / n || sheerAt(x, z)) return false; h = y; } return true; }

/** What of theirs lies on a way: it leads through a post, or between two of their ring. */
export type Past = 'watch' | 'post' | 'camp' | 'between';
export interface Avoid {
  /** Writes it down, if anything is another way round than it was. True: every way has to be looked for again. */ tell(front: Front | null): boolean;
  /** What lies on a way from this point of it on. */ past(line: readonly Point[], from: number): Past | null;
}
export function createAvoid(g: Ground): Avoid {
  const at = new Uint16Array(g.w * g.h); let was = '', posts: readonly PostNow[] = [];
  const all = [
    ...FRONT_PLAN.nodes.map((n) => ({ x: n.x, z: n.z, r: n.r + PLACE_M, more: GARRISON, theirs: (f: Front) => f.nodes.get(n.id)?.phase === 'enemy' })),
    // The place itself, and the camps that stand before it on their own, full of soldiers: rather by a long way round than along their fences.
    ...FRONT_PLAN.nodes.flatMap((n) => [{ x: n.x, z: n.z, r: roomOf(n) + FENCE_M }, ...n.camps.map((c) => ({ x: c.x, z: c.z, r: YARD_M }))].map((c) => ({ ...c, more: YARD, theirs: (f: Front) => f.nodes.get(n.id)?.phase === 'enemy' }))),
    ...(FRONT_PLAN.pickets ?? []).map((q) => ({ x: q.x, z: q.z, r: q.r + PICKET_M, more: GARRISON, theirs: (f: Front) => { const by = f.pickets?.get(q.id)?.by; return by === 'them' || by === 'line'; } })),
    ...HAUNTS.map((h) => ({ x: h.x, z: h.z, r: h.r + HAUNT_M, more: CAMP, theirs: () => h.dead === true || !isGone(frontNow(), h.id) })),
  ];
  const home = homeOf(FRONT_PLAN), out = (p: Point): number => Math.hypot(p.x - home.x, p.z - home.z);
  const squareAt = (x: number, z: number): number => { const i = Math.floor((x - g.x) / g.cell), k = Math.floor((z - g.z) / g.cell); return i < 0 || k < 0 || i >= g.w || k >= g.h ? -1 : k * g.w + i; };
  let more: number[] = [0]; g.brinks = gentle; g.height = contHeight; g.legs = createLegs(contRoads, { height: contHeight, wall: wallIn, straight: gentle });
  /** Where two of them reach, the worse one counts. */
  const ring = (o: Point, r: number, id: number, roads = true): void => {
    const i0 = Math.max(0, Math.floor((o.x - r - g.x) / g.cell)), i1 = Math.min(g.w - 1, Math.floor((o.x + r - g.x) / g.cell)), k0 = Math.max(0, Math.floor((o.z - r - g.z) / g.cell)), k1 = Math.min(g.h - 1, Math.floor((o.z + r - g.z) / g.cell));
    for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) if ((g.x + (i + 0.5) * g.cell - o.x) ** 2 + (g.z + (k + 0.5) * g.cell - o.z) ** 2 < r * r && (roads || contRoadDistance(g.x + (i + 0.5) * g.cell, g.z + (k + 0.5) * g.cell) > g.cell / 2) && more[at[k * g.w + i]!]! < more[id]!) at[k * g.w + i] = id;
  };
  /** The squares a stretch of our barricade lies in, but for those at its gates. It follows from its name, so it is worked out once. */
  const walls = new Map<string, readonly number[]>(), wallOf = (id: string): readonly number[] => {
    let l = walls.get(id); if (l) return l; const p = planOfWall(outpostNet(FRONT_PLAN), id), paces = p ? paceWall(p) : [], out = new Set<number>(), gates = paces.filter((q) => q.road < -0.3), near = GATE_M;
    // Two of them that only touch at a corner let somebody through between them: the one beside both belongs to it as well.
    let old = -1; for (const q of paces) { const i = q.shut || gates.some((o) => Math.hypot(o.x - q.x, o.z - q.z) < near) ? -1 : squareAt(q.x, q.z); if (i >= 0) { out.add(i); if (old >= 0 && old % g.w !== i % g.w && Math.floor(old / g.w) !== Math.floor(i / g.w)) out.add(Math.floor(old / g.w) * g.w + (i % g.w)); } old = i; }
    walls.set(id, l = [...out]); return l;
  };
  return {
    tell(front) {
      if (!front) return false; const v = frontNow(), works = hasNet(FRONT_PLAN) ? v.works ?? [] : [], now = `${all.map((o) => (o.theirs(front) ? '1' : '0')).join('')}|${v.posts?.map((p) => p.id + p.size[0]).join() ?? ''}|${works.join()}`; if (now === was) return false; was = now; at.fill(0); posts = v.posts ?? [];
      more = [0, ...all.map((o) => o.more)]; for (const [n, o] of all.entries()) if (now[n] === '1') ring(o, o.r, n + 1);
      const near = more.push(NEAR) - 1; for (const p of posts) ring(p, SEEN_M[p.size] + WIDER_M, near);
      for (const p of posts) ring(p, SEEN_M[p.size], more.push(POST[p.size]) - 1);
      const own = more.push(OURS) - 1; for (const id of works) for (const o of planOfWall(outpostNet(FRONT_PLAN), id)?.on ?? []) { const q = outpostOf(outpostNet(FRONT_PLAN), o.id as OutpostId); if (q) ring(q, OURS_M, own, false); }
      const barred = more.push(BARRED) - 1; for (const id of works) for (const i of wallOf(id)) at[i] = barred;
      g.danger = { at, more: Uint8Array.from(more) }; return true;
    },
    past(line, from) {
      let gone = 0, found: Past | null = null; const end = line.at(-1); if (!end || !posts.length) return null;
      for (let i = Math.max(1, from); i < line.length && gone < AHEAD_M; i++) {
        const p = line[i]!; gone += Math.hypot(p.x - line[i - 1]!.x, p.z - line[i - 1]!.z);
        for (const q of posts) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < SEEN_M[q.size] - g.cell) return q.size; if (q.front && d < PAST_M && Math.hypot(end.x - p.x, end.z - p.z) > PAST_M && out(end) > out(p) + OUTWARD_M) found = 'between'; }
      }
      return found;
    },
  };
}
