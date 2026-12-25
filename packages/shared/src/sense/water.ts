import { cos, hypot, sin } from '../exact.ts';
import { extentOf, type Drawn, type Ground, type Trouble } from './drawn.ts';

/** Belongs on the water: how much of what it covers has to lie over it at least, and whether one walks on it. */
const AFLOAT: readonly (readonly [RegExp, share: number, deck: boolean])[] = [[/^(rowboat|boat|f_raft|lake_lantern)$/, 0.85, false], [/^(dock|jetty)$/, 0.55, true], [/^boardwalk$/, 0.45, true], [/^stilt_(house|hut)/, 0.45, false]];
/** May stand in it all the same: what grows there, what the water has brought, and what was there before the water. */
const WET = /bridge|drowned|reeds?$|papyrus|stones$|lily|driftwood|ferry_post|candle_boats|spring_head|snag|mangrove|willow|cypress|coral|seastack|karst|iceblock|sluice|wheel|great_bell|wreck|ribs|sunk_|stopped_whirl|quay|steps|fernclump|marsh|barge|bones|web/;
/** Under this many metres of water nobody calls it standing in the water. */
const DEEP = 0.25;

const decks = new Map<string, number>();
/** The height most of what one can stand on lies at, over the model's own zero. */
function deckOf(d: Drawn): number {
  let y = decks.get(d.kind); if (y !== undefined) return y;
  const { p, f } = d.model, area = new Map<number, number>();
  for (let i = 0; i < f.length; i += 3) { const a = f[i]! * 3, b = f[i + 1]! * 3, c = f[i + 2]! * 3, up = (p[b + 2]! - p[a + 2]!) * (p[c]! - p[a]!) - (p[b]! - p[a]!) * (p[c + 2]! - p[a + 2]!), h = Math.round(((p[a + 1]! + p[b + 1]! + p[c + 1]!) / 3) * 10) / 10; if (up > 0.02) area.set(h, (area.get(h) ?? 0) + up / 2); }
  y = [...area].sort((m, n) => n[1] - m[1])[0]?.[0] ?? 0; decks.set(d.kind, y); return y;
}
const covers = new WeakMap<Drawn['model'], readonly [number, number, number, number]>();
/** What a model covers: left, right, behind, before. */
function coverOf(d: Drawn): readonly [number, number, number, number] {
  let c = covers.get(d.model); if (c) return c; const { p } = d.model; let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let q = 0; q < p.length; q += 3) { x0 = Math.min(x0, p[q]!); x1 = Math.max(x1, p[q]!); z0 = Math.min(z0, p[q + 2]!); z1 = Math.max(z1, p[q + 2]!); }
  covers.set(d.model, c = [x0, x1, z0, z1]); return c;
}
/** Docks, boats and houses on stilts are in the water, with their boards over it; and nothing else is. `aground`: what lies on dry land because the story wants it so. */
export function onWater(list: readonly Drawn[], g: Ground, aground: (d: Drawn) => boolean = () => false): Trouble[] {
  const out: Trouble[] = [];
  for (const d of list) {
    const rule = AFLOAT.find(([re]) => re.test(d.kind)), e = extentOf(d); if (!rule && WET.test(d.kind)) continue;
    const [u0, u1, v0, v1] = coverOf(d), c = cos(d.yaw), n = sin(d.yaw); let over = 0, level: number | null = null, bed = Infinity;
    for (let i = 0; i < 25; i++) { const u = (u0 + ((u1 - u0) * ((i % 5) + 0.5)) / 5) * d.sx, v = (v0 + ((v1 - v0) * (Math.floor(i / 5) + 0.5)) / 5) * d.sz, x = d.x + u * c + v * n, z = d.z - u * n + v * c, w = g.water(x, z); if (w !== null) { over++; level = Math.max(level ?? -Infinity, w); bed = Math.min(bed, g.height(x, z)); } }
    const all = 25;
    if (rule) {
      if (aground(d)) continue;
      if (level === null || over / all < rule[1]) { out.push({ rule: 'dry', what: d.kind, x: d.x, z: d.z, much: rule[1] - over / all, say: `lies on dry land: ${Math.round((100 * over) / all)} % of it over water` }); continue; }
      const deck = d.y + deckOf(d) * d.sy - level; if (rule[2] && (deck < 0.3 || deck > 1.2)) out.push({ rule: 'deck', what: d.kind, x: d.x, z: d.z, much: Math.abs(deck - 0.7), say: `boards ${deck.toFixed(2)} m over the water` });
      if (rule[2] && e.y0 > bed + 0.1) out.push({ rule: 'posts', what: d.kind, x: d.x, z: d.z, much: e.y0 - bed, say: `posts end ${(e.y0 - bed).toFixed(1)} m over the bottom` });
      continue;
    }
    const w = g.water(d.x, d.z); if (w === null || w - g.height(d.x, d.z) < DEEP || e.y0 > w + 0.4) continue;
    out.push({ rule: 'wet', what: d.kind, x: d.x, z: d.z, much: w - g.height(d.x, d.z), say: `stands in ${(w - g.height(d.x, d.z)).toFixed(1)} m of water` });
  }
  return out;
}

/** A river or a brook: its middle from the spring to the end, with the height of its water, and half its width. */
export interface Course { readonly name: string; readonly points: readonly { readonly x: number; readonly z: number; readonly y: number }[]; readonly half: number }
/** It comes from a spring or from beyond the edge, runs downhill between its banks without a gap, and ends in a lake, the sea, or beyond the edge. */
export function courses(list: readonly Course[], g: Ground, o: { spring(x: number, z: number): boolean; /** Height of standing water there, null where there is none. */ still(x: number, z: number): number | null; edge(x: number, z: number): boolean; /** The middle of the water it runs into. */ readonly into: { readonly x: number; readonly z: number } }): Trouble[] {
  const out: Trouble[] = [], say = (c: Course, x: number, z: number, much: number, text: string): void => { out.push({ rule: 'river', what: c.name, x, z, much, say: text }); };
  for (const c of list) {
    const a = c.points[0]!, b = c.points[c.points.length - 1]!, still = o.still(b.x, b.z);
    if (!o.spring(a.x, a.z) && !o.edge(a.x, a.z)) say(c, a.x, a.z, 1, 'comes from nowhere');
    if (!o.edge(b.x, b.z) && (still === null || Math.abs(still - b.y) > 0.12)) say(c, b.x, b.z, 1, still === null ? 'ends on dry land' : `ends ${(b.y - still).toFixed(1)} m over the lake`);
    // A pool at the end of it is not the lake: from there it has to go on over water until it is deeper than a brook.
    if (!o.edge(b.x, b.z)) for (let far = 1, l = hypot(o.into.x - b.x, o.into.z - b.z); far < l; far++) { const x = b.x + ((o.into.x - b.x) * far) / l, z = b.z + ((o.into.z - b.z) * far) / l, w = g.water(x, z); if (w === null) { say(c, x, z, 1, `is cut off from the lake by land ${far} m after its end`); break; } if (w - g.height(x, z) > 1.2) break; }
    for (let i = 0; i < c.points.length; i++) {
      const p = c.points[i]!, q = c.points[Math.min(i + 1, c.points.length - 1)]!, r = c.points[Math.max(0, i - 1)]!, l = hypot(q.x - r.x, q.z - r.z) || 1, nx = -(q.z - r.z) / l, nz = (q.x - r.x) / l, lake = o.still(p.x, p.z);
      if (q.y > p.y + 0.01) say(c, p.x, p.z, q.y - p.y, `runs uphill by ${(q.y - p.y).toFixed(2)} m`);
      if (g.height(p.x, p.z) > p.y - 0.1) say(c, p.x, p.z, g.height(p.x, p.z) - p.y, 'has no water in its bed');
      if (lake !== null && Math.abs(lake - p.y) < 0.6) continue;
      for (const s of [-1, 1]) { let best = -Infinity; for (const far of [1, 1.4, 1.9, 2.5]) best = Math.max(best, o.still(p.x + nx * s * c.half * far, p.z + nz * s * c.half * far) !== null ? p.y : g.height(p.x + nx * s * c.half * far, p.z + nz * s * c.half * far)); if (best < p.y - 0.06) say(c, p.x, p.z, p.y - best, `stands ${(p.y - best).toFixed(2)} m over its bank`); }
    }
  }
  return out;
}
