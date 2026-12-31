import { contRoads, theLand } from '@frontier/shared';
import { FRONT_PLAN, groundsFor } from '@frontier/shared/frontline';
import type { Run } from '../frontline/theatre.ts';
import { toX, toY, zoneShare, type Eye, type Hole, type Step } from './camera.ts';
import type { Continent } from './sheets.ts';
import type { Tie } from './marks.ts';
import { HOME_ZONE } from './words.ts';

/** Everything on the map that is a line or an area, drawn anew whenever one looks from somewhere else: so a road is as sharp from near as from afar. Metres in, px out. */
export interface Area { readonly x: number; readonly z: number; readonly r: number; readonly look: 'quest' | 'followed' | 'foes' }
/** Their line as it runs, and on which side of every run the ground before it lies: 1 to its left, -1 to its right. */
export interface Front { readonly runs: readonly { readonly points: Run; readonly ours: 1 | -1 }[] }
export interface Scene { readonly step: Step; readonly front: Front; readonly areas: readonly Area[]; /** Who sends whom his men, of the one somebody points at. */ readonly ties?: readonly Tie[]; readonly hover: string | null; readonly continent: Continent | null; /** Houses where people live, metres: only from near. */ readonly houses: readonly Path2D[]; /** Another word whenever names have to be set anew; and whether anything lies there already: signs and their names come first. */ readonly set: string; readonly free: (x: number, y: number, w: number, h: number) => boolean }

const DARK = 'rgb(16 20 22 / .72)', WATER = '#679aa9', BANK = 'rgb(22 42 50 / .6)', PAVED = '#f0e3c0', TRACK = '#d9c693', ROAD_RIM = 'rgb(36 27 17 / .82)', THEIRS = '#ff7a4f', GOLD = '#ffd36b';
const TOOTH_PX = 30;
/** A line through its points without the corners of the grid it was found on. */
export function smooth(run: Run, by = 5): Run {
  if (run.length < 5) return run;
  return run.map((p, i) => { const k = Math.min(by, i, run.length - 1 - i); if (!k) return p; let x = 0, z = 0; for (let j = i - k; j <= i + k; j++) { x += run[j]![0]; z += run[j]![1]; } return [x / (2 * k + 1), z / (2 * k + 1)] as const; });
}
/**
 * Which side of each run lies before their line: asked a little to both sides of it, all the way along. `before` is the rule of the war (`outside`), not who holds a place:
 * on the first day what lies next to the portal is theirs and before the line all the same.
 */
export function frontOf(runs: readonly Run[], before: (node: number) => boolean, /** Where the front moves it is asked of the spot itself. */ spot?: (x: number, z: number) => boolean | null): Front {
  const g = groundsFor(FRONT_PLAN), at = (x: number, z: number): number => { const c = Math.round((x - g.x0) / g.step), r = Math.round((z - g.z0) / g.step); return c < 0 || r < 0 || c >= g.n || r >= g.n ? -1 : g.owner[r * g.n + c]!; };
  return { runs: runs.map((run) => {
    const points = smooth(run); let left = 0;
    for (let i = 1; i < points.length; i += 3) { const [ax, az] = points[i - 1]!, [bx, bz] = points[i]!, l = Math.hypot(bx - ax, bz - az) || 1, nx = ((bz - az) / l) * 40, nz = (-(bx - ax) / l) * 40, a = at(ax + nx, az + nz), b = at(ax - nx, az - nz); left += spot ? Number(spot(ax + nx, az + nz) === true) - Number(spot(ax - nx, az - nz) === true) : (a >= 0 && before(a) ? 1 : 0) - (b >= 0 && before(b) ? 1 : 0); }
    return { points, ours: left >= 0 ? 1 : -1 } as const;
  }) };
}
const pathOf = (pts: readonly (readonly [number, number])[], close = false): Path2D => { const p = new Path2D(); pts.forEach(([x, z], i) => { if (i) p.lineTo(x, z); else p.moveTo(x, z); }); if (close) p.closePath(); return p; };

/** Whether the front runs through a piece of the map. */
export const crosses = (f: Front, e: Eye, o: Hole, x: number, y: number, w: number, h: number): boolean => f.runs.some((r) => r.points.some(([px, pz]) => Math.abs(toX(e, o, px) - x) < w / 2 && Math.abs(toY(e, o, pz) - y) < h / 2));

interface Letter { readonly c: string; readonly w: number; readonly x: number; readonly z: number; readonly turn: number }
export interface Ink { draw(e: Eye, o: Hole, scale: number, s: Scene): void; /** The zone of the continent under a point of the land, or null. */ zoneAt(x: number, z: number, c: Continent): string | null }
export function createInk(canvas: HTMLCanvasElement): Ink {
  const g = canvas.getContext('2d')!;
  let water: { p: Path2D; half: number }[] | null = null, roads: { p: Path2D; paved: boolean }[] = [], paths: Path2D[] = [], names: { text: string; long: number; line: (readonly [number, number])[] }[] = [], big: { rings: { name: string; p: Path2D }[]; veil: Path2D; roads: Path2D[]; rivers: Path2D; borders: Path2D } | null = null, bigOf: Continent | null = null, letters: Letter[] = [], setAs = '';
  const lay = (): void => {
    if (water) return;
    water = []; names = [];
    for (const r of theLand().rivers) {
      const p = r.points, third = Math.max(4, Math.ceil(p.length / 5));
      for (let i = 0; i < p.length - 1; i += third) { const piece = p.slice(i, i + third + 1); water.push({ p: pathOf(piece.map((q) => [q.x, q.z] as const)), half: piece[Math.floor(piece.length / 2)]!.half }); }
      const long = p.slice(1).reduce((m, q, i) => m + Math.hypot(q.x - p[i]!.x, q.z - p[i]!.z), 0);
      if (long > 1500) names.push({ text: r.name, long, line: p.filter((_, i) => i % 6 === 0).map((q) => [q.x, q.z] as const) });
    }
    names.sort((a, b) => b.long - a.long);
    paths = contRoads().filter((r) => r.path).map((r) => pathOf(smooth(r.points.map((q) => [q.x, q.z] as const), 2))); roads = contRoads().filter((r) => !r.path).map((r) => ({ p: pathOf(smooth(r.points.map((q) => [q.x, q.z] as const), 2)), paved: r.paved })).sort((a, b) => Number(a.paved) - Number(b.paved));
  };
  /**
   * Letters along a river, upright, where it runs straightest and nothing else lies: at the same spot however the map is pushed. Null: nowhere.
   * The line is taken a little smoother than it runs, or every bend would shake the letters.
   */
  const along = (n: { text: string; line: readonly (readonly [number, number])[] }, e: Eye, o: Hole, free: Scene['free']): Letter[] | null => {
    const { k } = e, w = [...n.text].map((c) => g.measureText(c).width + 1.6), want = w.reduce((a, b) => a + b, 0), line = smooth(n.line, 4), cum = [0];
    for (let i = 1; i < line.length; i++) cum.push(cum[i - 1]! + Math.hypot(line[i]![0] - line[i - 1]![0], line[i]![1] - line[i - 1]![1]) * k);
    const all = cum.at(-1)!; if (all < want * 1.4) return null;
    let from = 1; const point = (m: number): [number, number] => { let i = from; while (i > 1 && cum[i - 1]! > m) i--; while (i < cum.length - 1 && cum[i]! < m) i++; from = i; const t = (m - cum[i - 1]!) / (cum[i]! - cum[i - 1]! || 1), a = line[i - 1]!, b = line[i]!; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
    let best: Letter[] | null = null, least = Infinity;
    for (let m0 = all * 0.06; m0 + want < all * 0.96; m0 += Math.max(14, want / 5)) {
      const back = point(m0 + want)[0] < point(m0)[0], set: Letter[] = []; let m = back ? m0 + want : m0, was = NaN, bend = 0, sharp = 0;
      for (const [i, c] of [...n.text].entries()) { const mid = m + (back ? -w[i]! / 2 : w[i]! / 2), a = point(mid - 9), b = point(mid + 9), p = point(mid), turn = Math.atan2(b[1] - a[1], b[0] - a[0]) + (back ? Math.PI : 0), d = Number.isNaN(was) ? 0 : Math.abs(Math.atan2(Math.sin(turn - was), Math.cos(turn - was))); bend += d; sharp = Math.max(sharp, d); was = turn; set.push({ c, w: w[i]!, x: p[0], z: p[1], turn }); m += back ? -w[i]! : w[i]!; }
      if (sharp > 0.2 || bend > 1.3 || bend >= least || !set.every((q, i) => i % 2 === 1 || free(toX(e, o, q.x), toY(e, o, q.z), 18, 18))) continue;
      least = bend; best = set;
    }
    return best;
  };
  const teeth = (f: Front, e: Eye, o: Hole): void => {
    g.beginPath();
    for (const { points, ours } of f.runs) {
      let left = TOOTH_PX / 2;
      for (let i = 1; i < points.length; i++) {
        const ax = toX(e, o, points[i - 1]![0]), ay = toY(e, o, points[i - 1]![1]), bx = toX(e, o, points[i]![0]), by = toY(e, o, points[i]![1]), l = Math.hypot(bx - ax, by - ay); if (l < 0.01) continue;
        const ux = (bx - ax) / l, uy = (by - ay) / l, nx = uy * ours, ny = -ux * ours; let m = left;
        for (; m < l; m += TOOTH_PX) { const x = ax + ux * m, y = ay + uy * m; if (x < -9 || y < -9 || x > o.w + 9 || y > o.h + 9) continue; g.moveTo(x - ux * 5, y - uy * 5); g.lineTo(x + nx * 7.5, y + ny * 7.5); g.lineTo(x + ux * 5, y + uy * 5); g.closePath(); }
        left = m - l;
      }
    }
  };
  const world = (e: Eye, o: Hole, scale: number): void => { g.setTransform(scale * e.k, 0, 0, scale * e.k, scale * toX(e, o, 0), scale * toY(e, o, 0)); }, flat = (scale: number): void => { g.setTransform(scale, 0, 0, scale, 0, 0); };
  const stroke = (p: Path2D, colour: string, px: number, k: number): void => { g.strokeStyle = colour; g.lineWidth = px / k; g.stroke(p); };

  const drawZone = (e: Eye, o: Hole, scale: number, s: Scene, share: number): void => {
    lay(); const { k } = e;
    g.globalAlpha = share; world(e, o, scale);
    const wet = (half: number): number => Math.max(0.8, Math.min(2.6, half * 0.26), half * 2 * k);
    for (const w of water!) stroke(w.p, BANK, wet(w.half) + 1.3, k);
    for (const w of water!) stroke(w.p, WATER, wet(w.half), k);
    // What feet have worn is a dotted line, and only from near by.
    if (k > 0.13) { g.setLineDash([3.2 / k, 3 / k]); for (const p of paths) stroke(p, DARK, 2.4, k); for (const p of paths) stroke(p, TRACK, 1.2, k); g.setLineDash([]); }
    const wide = (paved: boolean): number => (paved ? Math.max(2.1, Math.min(6, 8 * k)) : Math.max(1.15, Math.min(4, 5.5 * k)));
    for (const r of roads) stroke(r.p, ROAD_RIM, wide(r.paved) + (r.paved ? 2 : 1.5), k);
    for (const r of roads) stroke(r.p, r.paved ? PAVED : TRACK, wide(r.paved), k);
    if (s.step === 2) for (const p of s.houses) { g.fillStyle = 'rgb(74 50 33 / .92)'; g.fill(p); stroke(p, 'rgb(30 20 13 / .55)', 0.8, k); }
    for (const a of s.areas) {
      if (a.look === 'foes' && s.step === 0) continue;
      const r = Math.max(a.r, (a.look === 'foes' ? 9 : 11) / k); g.beginPath(); g.arc(a.x, a.z, r, 0, Math.PI * 2);
      g.fillStyle = a.look === 'foes' ? 'rgb(206 62 38 / .20)' : a.look === 'followed' ? 'rgb(255 204 92 / .26)' : 'rgb(255 204 92 / .13)'; g.fill();
      g.strokeStyle = a.look === 'foes' ? 'rgb(255 150 118 / .8)' : a.look === 'followed' ? GOLD : 'rgb(255 214 120 / .6)'; g.lineWidth = (a.look === 'followed' ? 2 : 1.3) / k; g.setLineDash(a.look === 'foes' ? [4 / k, 4 / k] : []); g.stroke(); g.setLineDash([]);
    }
    if (s.front.runs.length) {
      const p = new Path2D(); for (const r of s.front.runs) p.addPath(pathOf(r.points));
      stroke(p, 'rgb(20 8 5 / .78)', 6.4, k);
      flat(scale); teeth(s.front, e, o); g.strokeStyle = 'rgb(20 8 5 / .78)'; g.lineWidth = 3; g.stroke(); g.fillStyle = THEIRS; g.fill();
      world(e, o, scale); stroke(p, THEIRS, 2.8, k);
    }
    flat(scale);
    for (const [rim, px] of [[true, 4.6], [false, 2]] as const) for (const t of s.ties ?? []) { const x = toX(e, o, t.from.x), y = toY(e, o, t.from.z), u = toX(e, o, t.to.x), v = toY(e, o, t.to.z); g.beginPath(); g.moveTo(x, y); g.lineTo(u, v); g.strokeStyle = rim ? 'rgb(20 8 5 / .7)' : t.up ? '#ffb08e' : '#ffe0c2'; g.lineWidth = px + (t.up ? 1 : 0); g.setLineDash(t.up && !rim ? [7, 4] : []); g.stroke(); g.setLineDash([]); if (!rim) { g.beginPath(); g.arc(u, v, 3.4, 0, Math.PI * 2); g.fillStyle = '#ffe0c2'; g.fill(); } }
    if (s.step > 0) {
      const size = s.step === 1 ? 11 : 12.5; g.font = `italic 500 ${size}px Inter, sans-serif`; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
      if (setAs !== s.set) {
        setAs = s.set; letters = []; const free: Scene['free'] = (x, y, w, h) => s.free(x, y, w, h) && letters.every((q) => Math.abs(toX(e, o, q.x) - x) > 24 || Math.abs(toY(e, o, q.z) - y) > 20);
        for (const n of names) if (s.step === 2 || n.long > 2300) letters.push(...(along(n, e, o, free) ?? []));
      }
      g.lineWidth = 3; g.strokeStyle = 'rgb(14 28 34 / .75)'; g.fillStyle = '#b7dbe3';
      for (const q of letters) { const x = toX(e, o, q.x), y = toY(e, o, q.z); if (x < -20 || y < -20 || x > o.w + 20 || y > o.h + 20) continue; g.save(); g.translate(x, y); g.rotate(q.turn); g.strokeText(q.c, -q.w / 2, -size * 0.42); g.fillText(q.c, -q.w / 2, -size * 0.42); g.restore(); }
    }
    g.globalAlpha = 1;
  };
  const layBig = (c: Continent): NonNullable<typeof big> => {
    if (big && bigOf === c) return big;
    const ring = (flat_: readonly number[]): (readonly [number, number])[] => { const out: (readonly [number, number])[] = []; for (let i = 0; i < flat_.length; i += 2) out.push([flat_[i]! * 10, flat_[i + 1]! * 10]); return out; };
    const veil = new Path2D(), rings = c.zones.map((z) => { const p = new Path2D(); for (const r of z.rings) { const q = pathOf(ring(r), true); p.addPath(q); if (z.name !== HOME_ZONE) veil.addPath(q); } return { name: z.name, p }; }), rivers = new Path2D(), borders = new Path2D(), ways = [0, 1, 2, 3].map(() => new Path2D());
    for (const r of c.borders) borders.addPath(pathOf(ring(r))); for (const r of c.rivers) rivers.addPath(pathOf(ring(r))); for (const r of c.roads) ways[r.size]!.addPath(pathOf(ring(r.p)));
    bigOf = c; return big = { rings, veil, roads: ways, rivers, borders };
  };
  const drawContinent = (e: Eye, o: Hole, scale: number, s: Scene, share: number): void => {
    const c = s.continent; if (!c) return; const b = layBig(c), { k } = e, home = b.rings.find((r) => r.name === HOME_ZONE)!;
    g.globalAlpha = share; world(e, o, scale);
    // Zones that are not made yet stand back; ours has the light.
    g.fillStyle = 'rgb(20 29 35 / .40)'; g.fill(b.veil);
    stroke(b.rivers, BANK, 3, k); stroke(b.rivers, WATER, 1.7, k);
    for (const [i, w, a] of [[1, 1, 0.5], [2, 1.5, 0.75], [3, 2.3, 1]] as const) { g.globalAlpha = share * a; stroke(b.roads[i]!, ROAD_RIM, w + 1.6, k); stroke(b.roads[i]!, i === 3 ? '#f1d9a0' : TRACK, w, k); }
    g.globalAlpha = share;
    stroke(b.borders, 'rgb(12 17 20 / .5)', 3.6, k); stroke(b.borders, 'rgb(240 234 216 / .5)', 1.2, k);
    const over = s.hover && s.hover !== HOME_ZONE ? b.rings.find((r) => r.name === s.hover) : null;
    if (over) { g.fillStyle = 'rgb(236 230 212 / .14)'; g.fill(over.p); stroke(over.p, 'rgb(244 240 226 / .95)', 1.8, k); }
    g.save(); g.shadowColor = 'rgb(255 200 90 / .9)'; g.shadowBlur = 16 * scale; stroke(home.p, GOLD, 2.4, k); g.restore();
    if (s.hover === HOME_ZONE) { g.fillStyle = 'rgb(255 211 107 / .16)'; g.fill(home.p); }
    flat(scale);
    for (const z of c.zones) { const x = toX(e, o, z.seat[0] * 10), y = toY(e, o, z.seat[1] * 10), last = z.name === 'Fire Lands', r = last ? 5.5 : 3.2; g.beginPath(); g.moveTo(x, y - r - 1); g.lineTo(x + r + 1, y); g.lineTo(x, y + r + 1); g.lineTo(x - r - 1, y); g.closePath(); g.fillStyle = last ? '#ff7a4f' : z.name === HOME_ZONE ? GOLD : '#e9e2cd'; g.strokeStyle = DARK; g.lineWidth = 2.4; g.stroke(); g.fill(); }
    g.globalAlpha = 1;
  };
  return {
    draw(e, o, scale, s) {
      const w = Math.round(o.w * scale), h = Math.round(o.h * scale); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } else { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); }
      g.lineCap = g.lineJoin = 'round'; const share = zoneShare(e.k, o);
      if (share < 1) drawContinent(e, o, scale, s, 1 - share);
      if (share > 0) drawZone(e, o, scale, s, share);
    },
    zoneAt(x, z, c) { const b = layBig(c); g.setTransform(1, 0, 0, 1, 0, 0); return b.rings.find((r) => g.isPointInPath(r.p, x, z))?.name ?? null; },
  };
}
