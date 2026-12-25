import { cos, hypot, sin } from '../exact.ts';
import type { RegionId } from '../continent/api.ts';
import { contRoadDistance, contSites, contSlope, regionAt, waterAt } from '../continent/index.ts';
import { holdOn } from '../war/defs.ts';
import type { RegionContent } from './author.ts';
import { edgeAt, reachIn, type Outline } from './outline.ts';

/**
 * Places as large as the country has room for. An author says where a place is and how big its heart is; from there it
 * spreads in every direction by itself until something is in the way: a town, the walls of the Host, a neighbour, a cliff,
 * the water. Along a road that leads out of it it goes further, so that one comes into it slowly. What the author has
 * put somewhere stays in the heart, where it was; what is added stands in the ring (plan.ts).
 */
const SECTORS = 24, STEP = 0.06;
/** Times as far from the middle, at the most: small ones spread more than those that were large already. And along a road. */
const most = (r: number): number => (r < 90 ? 1.7 : r < 130 ? 1.62 : r < 170 ? 1.55 : 1.48);
const ROAD = 1.3;
/** Metres from the outline of a hub, and from the ground of the Host. */
const OFF_HUB = 26, OFF_HOLD = 14;

/** Only where the author has said what the places are made of: size without anything in it is nobody's idea of a place. */
export const spreads = (book: RegionContent): boolean => Object.values(book.draft.areas).some((a) => a.grounds);

export interface Heart { id: string; outline: Outline; /** Hubs do not grow, but are in the way. */ hub: { r: number } | null }

export function growPlaces(region: RegionId, hearts: readonly Heart[]): Map<string, Outline> {
  const now = new Map(hearts.map((h) => [h.id, h.outline])), growing = hearts.filter((h) => !h.hub), f = new Map(growing.map((h) => [h.id, Array.from({ length: SECTORS }, () => 1)]));
  const sites = contSites().filter((s) => s.kind === 'founding' || s.kind === 'dungeon');
  const angle = (i: number): number => (i / SECTORS) * Math.PI * 2;
  const cap = new Map(growing.map(({ id, outline: o }) => [id, Array.from({ length: SECTORS }, (_, i) => { let road = false; for (let k = -2; k <= 2 && !road; k++) for (const d of [1.05, 1.25, 1.5]) { const a = angle(i) + (k / 5) * (angle(1)), e = edgeAt(o, a) * d; if (contRoadDistance(o.x + sin(a) * e, o.z + cos(a) * e) < 3) { road = true; break; } } return most(o.r) * (road ? ROAD : 1); })]));
  const free = (id: string, x: number, z: number): boolean => {
    if (regionAt(x, z) !== region || (waterAt(x, z)?.depth ?? 0) > 1.2 || contSlope(x, z, 4) > 1.05 || holdOn(x, z, OFF_HOLD)) return false;
    for (const s of sites) if (hypot(s.x - x, s.z - z) < s.r + 12) return false;
    for (const h of hearts) { if (h.id === id) continue; const o = now.get(h.id)!; if (h.hub ? hypot(o.x - x, o.z - z) < h.hub.r + OFF_HUB : reachIn(o, x, z) < 1.05) return false; }
    return true;
  };
  for (let round = 0; round < 40; round++) {
    let any = false;
    for (const { id, outline: o } of growing) {
      const g = f.get(id)!, limit = cap.get(id)!, next = g.map((v, i) => {
        // Over a brook or a boulder, not over a lake: what is behind it has to be good again within a few steps.
        const a = angle(i), e = edgeAt(o, a);
        for (let k = 1; k <= 3; k++) { const w = v + STEP * k; if (w > limit[i]!) return v; if (free(id, o.x + sin(a) * e * w, o.z + cos(a) * e * w)) return w; }
        return v;
      });
      // No spikes: a sector goes at most a third further than those beside it.
      for (let i = 0; i < SECTORS; i++) { const side = Math.max(g[(i + 1) % SECTORS]!, g[(i + SECTORS - 1) % SECTORS]!) * 1.36; if (next[i]! > side) next[i] = g[i]!; }
      if (next.some((v, i) => v !== g[i])) { any = true; f.set(id, next); now.set(id, spread(o, next)); }
    }
    if (!any) break;
  }
  return now;
}

/** `r` is what it was on average: who only asks how large a place is gets the truth. */
function spread(o: Outline, g: readonly number[]): Outline {
  const mean = g.reduce((s, v) => s + v, 0) / g.length;
  return { ...o, r: o.r * mean, heart: o.r, grow: g.map((v) => v / mean) };
}
