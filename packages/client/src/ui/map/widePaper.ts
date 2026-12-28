import { DUNGEONS, areaWithin, groundOf, isWide, placeWithin, type DungeonDef, type DungeonGround, type DungeonId, type FloorPiece, type Pt, type Tier } from '@frontier/shared';
import { HALL_K, type HallSheet } from './hallPaper.ts';

/**
 * The plan of a dungeon with land in it, or with one floor over another: a page for each part it is told in (DungeonDef.sheets). The land is
 * shaded by the very heights one walks on, with a line for every few metres of rise; floors lie on it, and bridges over it.
 */
export interface HallPage { readonly id: string; readonly name: string; readonly rooms: ReadonlySet<string> }
const pages = new Map<string, readonly HallPage[]>();
export function hallPages(id: DungeonId): readonly HallPage[] {
  let p = pages.get(id); if (p) return p;
  const def = DUNGEONS[id], all = new Set(def.rooms.map((r) => r.id));
  pages.set(id, p = isWide(def) && def.sheets?.length ? def.sheets.map((s) => ({ id: s.id, name: s.name, rooms: new Set(s.rooms) })) : [{ id: '', name: def.name, rooms: all }]);
  return p;
}
/** The page a room is on; the first where nobody has said. */
export const pageWith = (id: DungeonId, room: string | undefined): HallPage => hallPages(id).find((p) => room !== undefined && p.rooms.has(room)) ?? hallPages(id)[0]!;

/** From the lowest ground to the highest. */
const RAMP = [[104, 116, 112], [141, 146, 126], [196, 180, 138], [226, 209, 163], [240, 229, 194]] as const;
const DARK = '#2b211a', INK = '#1b1322', EARTH = '#4a3422';
/** Px of the shading for a metre, and metres of rise from line to line. */
const FINE = 2, LINE_M = 4;
const p1 = (v: number): string => v.toFixed(1);
const toneAt = (t: number): readonly [number, number, number] => { const s = Math.max(0, Math.min(1, t)) * (RAMP.length - 1), i = Math.min(RAMP.length - 2, Math.floor(s)), f = s - i, a = RAMP[i]!, b = RAMP[i + 1]!; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; };

interface Extent { minX: number; minZ: number; maxX: number; maxZ: number; low: number; high: number }
/** How far the page reaches, and from what height to what. */
function extentOf(def: DungeonDef, g: DungeonGround, page: HallPage): Extent {
  const e: Extent = { minX: Infinity, minZ: Infinity, maxX: -Infinity, maxZ: -Infinity, low: Infinity, high: -Infinity }, put = (s: readonly Pt[]): void => { for (const [x, z] of s) { e.minX = Math.min(e.minX, x); e.maxX = Math.max(e.maxX, x); e.minZ = Math.min(e.minZ, z); e.maxZ = Math.max(e.maxZ, z); } };
  for (const f of def.floors) if (page.rooms.has(f.room)) { put(f.shape); e.low = Math.min(e.low, f.y, f.rise ?? f.y); e.high = Math.max(e.high, f.y, f.rise ?? f.y); }
  for (const l of def.lands ?? []) { if (page.rooms.has(l.room)) put(l.outline); for (const p of l.places ?? []) if (page.rooms.has(p.room)) put(p.shape); }
  for (const t of g.tiers) for (const l of t.lands) for (let k = 0; k < l.y.length; k += 7) if (l.cover[k]! > 0 && page.rooms.has(l.rooms[l.room[k]!]!.id)) { e.low = Math.min(e.low, l.y[k]!); e.high = Math.max(e.high, l.y[k]!); }
  if (e.minX > e.maxX) Object.assign(e, { ...g.bounds, low: 0, high: 1 });
  return { ...e, minX: e.minX - 4, minZ: e.minZ - 4, maxX: e.maxX + 4, maxZ: e.maxZ + 4 };
}

/** The shaded land of the page as a picture, or '' where nothing can be painted (tests). */
function shade(g: DungeonGround, page: HallPage, e: Extent): string {
  const canvas = typeof document === 'undefined' ? null : document.createElement('canvas'), w = Math.ceil((e.maxX - e.minX) * FINE), h = Math.ceil((e.maxZ - e.minZ) * FINE); if (!canvas) return '';
  canvas.width = w; canvas.height = h; const pen = canvas.getContext('2d'); if (!pen) return '';
  const img = pen.createImageData(w, h), px = img.data, rows: (Float32Array | null)[] = [], span = Math.max(1, e.high - e.low);
  // On top of each other as they are: a land on a tier lies over the ground.
  for (const t of g.tiers) for (const l of t.lands) {
    const heights = (j: number): Float32Array => rows[j] ??= Float32Array.from({ length: w }, (_, i) => { const x = e.minX + (i + 0.5) / FINE, z = e.minZ + (j + 0.5) / FINE; return l.inside(x, z) ? l.height(x, z) : NaN; });
    rows.length = 0;
    for (let j = 0; j < h; j++) {
      const row = heights(j), next = j + 1 < h ? heights(j + 1) : row; if (j > 1) rows[j - 1] = null;
      const z = e.minZ + (j + 0.5) / FINE, r = Math.round((z - l.minZ) / l.cell);
      for (let i = 0; i < w; i++) {
        const y = row[i]!; if (Number.isNaN(y)) continue;
        const c = Math.round((e.minX + (i + 0.5) / FINE - l.minX) / l.cell), room = l.rooms[l.room[Math.max(0, Math.min(l.rows - 1, r)) * l.cols + Math.max(0, Math.min(l.cols - 1, c))]!]!; if (!page.rooms.has(room.id)) continue;
        const right = row[i + 1] ?? NaN, under = next[i] ?? NaN, dx = Number.isNaN(right) ? 0 : (right - y) * FINE, dz = Number.isNaN(under) ? 0 : (under - y) * FINE, steep = Math.hypot(dx, dz);
        // Light from the north-west, as on every map. A face nobody gets up is ink; every fourth metre has its line.
        let k = 1 + Math.max(-0.34, Math.min(0.2, (dx + dz) * 0.32)); if (steep > 0.84) k *= 0.5; else if (Math.floor(y / LINE_M) !== Math.floor((Number.isNaN(right) ? y : right) / LINE_M) || Math.floor(y / LINE_M) !== Math.floor((Number.isNaN(under) ? y : under) / LINE_M)) k *= 0.8;
        const [a, b, d] = toneAt((y - e.low) / span), o = (j * w + i) * 4; px[o] = a * k; px[o + 1] = b * k; px[o + 2] = d * k; px[o + 3] = 255;
      }
    }
  }
  pen.putImageData(img, 0, 0); return canvas.toDataURL('image/png');
}

/** Where a name stands best in a shape: far from its sides. */
function heart(shape: readonly Pt[], wanted: (x: number, z: number) => boolean): { x: number; z: number; room: number } {
  const xs = shape.map((p) => p[0]), zs = shape.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), step = Math.max(1, Math.min(x1 - x0, z1 - z0) / 9); let best = { x: (x0 + x1) / 2, z: (z0 + z1) / 2, room: -1 };
  for (let x = x0 + step / 2; x < x1; x += step) for (let z = z0 + step / 2; z < z1; z += step) { const d = placeWithin(shape, x, z); if (d > best.room && wanted(x, z)) best = { x, z, room: d }; }
  return best;
}

const sheets = new Map<string, HallSheet>();
export function wideSheet(id: DungeonId, page: HallPage): HallSheet {
  const key = `${id}/${page.id}`; let s = sheets.get(key); if (s) return s;
  const def = DUNGEONS[id], g = groundOf(id), e = extentOf(def, g, page), w = (e.maxX - e.minX) * HALL_K, h = (e.maxZ - e.minZ) * HALL_K, to = (x: number, z: number) => ({ x: (x - e.minX) * HALL_K, y: (z - e.minZ) * HALL_K }), span = Math.max(1, e.high - e.low);
  const path = (shape: readonly Pt[]): string => `M${shape.map(([x, z]) => { const p = to(x, z); return `${p1(p.x)} ${p1(p.y)}`; }).join('L')}z`, line = (v: { ax: number; az: number; bx: number; bz: number }): string => { const a = to(v.ax, v.az), b = to(v.bx, v.bz); return `<path d="M${p1(a.x)} ${p1(a.y)}L${p1(b.x)} ${p1(b.y)}"/>`; };
  const tone = (f: FloorPiece): string => { const [a, b, c] = toneAt(((f.y + (f.rise ?? f.y)) / 2 - e.low) / span); return `rgb(${[a, b, c].map((v) => Math.round(Math.min(255, v * 1.08 + 6))).join()})`; }, here = def.floors.filter((f) => page.rooms.has(f.room)), named = (t: Tier): string | undefined => (t.sheet === 0 ? undefined : t.id);
  let out = `<rect width="100%" height="100%" fill="${DARK}"/>`;
  const land = shade(g, page, e); if (land) out += `<image href="${land}" width="${w}" height="${h}"/>`; else for (const l of def.lands ?? []) if (page.rooms.has(l.room)) out += `<path d="${path(l.outline)}" fill="#c4b48a"/>`;
  for (const d of def.deeps ?? []) if (d.look) for (const sh of d.shapes ?? []) out += `<path d="${path(sh)}" fill="#20404a" opacity=".55"/>`;
  for (const p of g.wild) { const a = to(p.x, p.z); if (p.r > 0 && a.x > 0 && a.y > 0 && a.x < w && a.y < h) out += `<circle cx="${p1(a.x)}" cy="${p1(a.y)}" r="4" fill="#5d6a46" opacity=".7"/>`; }
  // The ground first, and whatever goes over it after that, with a dark rim so that one sees that it does.
  for (const t of g.tiers) {
    const mine = here.filter((f) => f.tier === named(t));
    if (named(t)) out += `<g stroke="${INK}" stroke-width="7" stroke-linejoin="round" fill="none" opacity=".75">${mine.map((f) => `<path d="${path(f.shape)}"/>`).join('')}</g>`;
    for (const f of mine) {
      out += `<path d="${path(f.shape)}" fill="${tone(f)}"${f.steps ? ' stroke="#00000030" stroke-width="2"' : ''}/>`;
      const up = f.ramp ? [f.ramp.from, f.ramp.to] : f.rise !== undefined && Math.abs(f.rise - f.y) > 0.8 && f.shape.length === 4 ? [[(f.shape[0]![0] + f.shape[1]![0]) / 2, (f.shape[0]![1] + f.shape[1]![1]) / 2], [(f.shape[2]![0] + f.shape[3]![0]) / 2, (f.shape[2]![1] + f.shape[3]![1]) / 2]] : null; if (!up) continue;
      const a = to(up[0]![0]!, up[0]![1]!), b = to(up[1]![0]!, up[1]![1]!), n = Math.max(2, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / 7)), dx = (b.x - a.x) / n, dy = (b.y - a.y) / n, l = Math.hypot(dx, dy) || 1;
      for (let i = 1; i < n; i++) { const x = a.x + dx * i, y = a.y + dy * i; out += `<path d="M${p1(x - (dy / l) * 6)} ${p1(y + (dx / l) * 6)}L${p1(x + (dy / l) * 6)} ${p1(y - (dx / l) * 6)}" stroke="${EARTH}" stroke-width="1.5"/>`; }
    }
    const beside = (v: { ax: number; az: number; bx: number; bz: number; nx: number; nz: number }): boolean => { const q = t.at((v.ax + v.bx) / 2 + v.nx * 0.5, (v.az + v.bz) / 2 + v.nz * 0.5); return q !== null && page.rooms.has(q.room.id); };
    out += `<g stroke="${INK}" stroke-width="3.4" stroke-linecap="round">${t.walls.filter((v) => (v.kind === 'wall' || v.kind === 'rock') && beside(v)).map(line).join('')}</g><g stroke="${EARTH}" stroke-width="1.8">${t.walls.filter((v) => v.kind !== 'wall' && v.kind !== 'rock' && beside(v)).map(line).join('')}</g>`;
  }
  // Water ends where the ground does, however roughly its pool is written.
  out += `<clipPath id="ground">${here.map((f) => `<path d="${path(f.shape)}"/>`).join('')}${(def.lands ?? []).flatMap((l) => [...(page.rooms.has(l.room) ? [l.outline] : []), ...(l.places ?? []).filter((p) => page.rooms.has(p.room)).map((p) => p.shape)]).map((p) => `<path d="${path(p)}"/>`).join('')}</clipPath><g clip-path="url(#ground)">`;
  for (const q of def.pools) if (q.look !== 'film') for (const sh of q.shapes) { const c = sh.reduce((a, p) => [a[0]! + p[0] / sh.length, a[1]! + p[1] / sh.length], [0, 0]), at = (g.tiers.find((t) => named(t) === q.tier) ?? g.tiers[0]!).at(c[0]!, c[1]!); if (!at || page.rooms.has(at.room.id)) out += `<path d="${path(sh)}" fill="#3f7f8c" opacity=".3"/>`; }
  out += '</g>';
  const image = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${out}</svg>`)}")`;
  const shapes = (room: string): readonly (readonly Pt[])[] => [...def.floors.filter((f) => f.room === room).map((f) => f.shape), ...(def.lands ?? []).flatMap((l) => (l.room === room ? [l.outline] : (l.places ?? []).filter((p) => p.room === room).map((p) => p.shape)))];
  // A place in a land, but not where another place in it has the name.
  const own = (room: string, x: number, z: number): boolean => g.tiers.some((t) => t.at(x, z)?.room.id === room), hearts = new Map<string, { x: number; y: number; size: number }>();
  const heartOf = (room: string): { x: number; y: number; size: number } => { let q = hearts.get(room); if (!q) { const all = shapes(room), best = all.reduce((a, b) => (Math.abs(areaWithin(b)) > Math.abs(areaWithin(a)) ? b : a), all[0] ?? [[e.minX, e.minZ], [e.maxX, e.minZ], [e.maxX, e.maxZ]]), c = heart(best, (x, z) => own(room, x, z)); hearts.set(room, q = { ...to(c.x, c.z), size: all.reduce((t, p) => t + Math.abs(areaWithin(p)), 0) }); } return q; };
  s = {
    w, h, image, to, page: page.id,
    outline: (room) => shapes(room).map(path).join(''), middle: heartOf, size: (room) => heartOf(room).size,
    // Everything is dark but what one has seen, whatever else lies over or under it.
    veil: (seen) => `<defs><mask id="unseen"><rect width="100%" height="100%" fill="#fff"/>${def.rooms.filter((r) => page.rooms.has(r.id) && seen.has(r.id)).map((r) => shapes(r.id).map((p) => `<path class="is-open" d="${path(p)}"/>`).join('')).join('')}</mask></defs><rect width="100%" height="100%" class="is-dark" mask="url(#unseen)"/>`,
  };
  sheets.set(key, s); return s;
}
