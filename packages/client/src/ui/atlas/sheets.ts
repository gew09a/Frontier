import { FRONT_PLAN, NEAR_LANDS, groundsFor, neighborHere, type NearLand } from '@frontier/shared/frontline';
import { landLabour } from '../../render/env/continent/shared-labour.ts';
import { div, h } from '../dom.ts';
import { CONTINENT_SHEET, ZONE_SHEET, toX, toY, zoneShare, type Eye, type Hole } from './camera.ts';

/** The painted sheets (scripts/worldgen/atlas): the zone, four pieces of it twice as fine, and the continent. Fetched when the map is opened for the first time, the fine ones when somebody looks closely, the continent when somebody steps back. */
const at = (name: string): string => ({
  zone: new URL('./sheets/saltmouth.webp', import.meta.url).href, f00: new URL('./sheets/saltmouth-00.webp', import.meta.url).href, f01: new URL('./sheets/saltmouth-01.webp', import.meta.url).href, f10: new URL('./sheets/saltmouth-10.webp', import.meta.url).href, f11: new URL('./sheets/saltmouth-11.webp', import.meta.url).href,
  land: new URL('./sheets/saltmouth-land.webp', import.meta.url).href, continent: new URL('./sheets/continent.webp', import.meta.url).href, lines: new URL('./sheets/continent.json', import.meta.url).href,
} as Record<string, string>)[name]!;
/** Metres to a pixel of the sheet of the zone and of its fine pieces, and where these begin (FINE in zone.py). */
const COARSE = 5, FINE = 2.5, FINE_AT = { x: -3500, z: -4100, w: 1520, h: 1640 };
export interface Continent {
  readonly zones: readonly { readonly name: string; readonly at: readonly [number, number]; /** Metres round `at` that are its own. */ readonly room: number; readonly seat: readonly [number, number]; readonly rings: readonly (readonly number[])[] }[];
  readonly borders: readonly (readonly number[])[]; /** All measures but `room` in tens of metres. `size`: 3 the emperor's road, 2 large, 1 small, 0 to a village. */ readonly roads: readonly { readonly size: 0 | 1 | 2 | 3; readonly p: readonly number[] }[]; readonly rivers: readonly (readonly number[])[];
}
export interface Sheets {
  place(e: Eye, o: Hole, /** Device pixels to one of the HUD's. */ dense: number, /** It is being pushed or looked at more closely just now. */ moving: boolean): void;
  /** Whose ground is whose: `side` of the n-th place of the plan, 1 ours, 2 theirs. */ tint(side: (node: number) => 0 | 1 | 2, /** Another division of the land than that among the places. */ by?: { readonly grid: readonly [n: number, x0: number, z0: number, step: number]; readonly owner: Int16Array }): void;
  /** The zone can be seen. */ readonly ready: boolean; /** The continent and its lines, once they are there. */ readonly continent: Continent | null; fetchContinent(): void;
}
type Rgb = readonly [number, number, number];
const OURS: Rgb = [64, 196, 206], THEIRS: Rgb = [214, 66, 40];
/** Strength of the colour far from any border and right at the front, and how many metres it takes to fade. */
const FAR = { 1: 21, 2: 10 } as const, NEAR = { 1: 66, 2: 60 } as const, FADE_M = 240;
/** Its own grid: all of the zone, 32 m apart. */
const GRID = 275, GRID_M = 32, GRID_AT = -4400;

/** Twice over the grid, there and back: every point hears from its neighbours what is nearest. */
function reach(n: number, ask: (i: number, of: number, metres: number) => void): void {
  for (let i = n + 1; i < n * n - n; i++) { ask(i, i - 1, 1); ask(i, i - n, 1); ask(i, i - n - 1, 1.414); ask(i, i - n + 1, 1.414); }
  for (let i = n * n - n - 2; i > n; i--) { ask(i, i + 1, 1); ask(i, i + n, 1); ask(i, i + n + 1, 1.414); ask(i, i + n - 1, 1.414); }
}
/** The place each point of the grid belongs to; whatever belongs to none, a mountain or the sea, to the nearest. It fades with the way there, and the mask cuts it to the land. */
export function spread(g: { readonly n: number; readonly x0: number; readonly z0: number; readonly step: number; readonly owner: Int8Array | Int16Array }): { owner: Int16Array; /** Steps to the ground of anybody. */ off: Float32Array } {
  const n = GRID, out = new Int16Array(n * n).fill(-1), far = new Float32Array(n * n).fill(1e6);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const c = Math.round((GRID_AT + (i + 0.5) * GRID_M - g.x0) / g.step), r = Math.round((GRID_AT + (j + 0.5) * GRID_M - g.z0) / g.step), o = c < 0 || r < 0 || c >= g.n || r >= g.n ? -1 : g.owner[r * g.n + c]!; if (o >= 0) { out[j * n + i] = o; far[j * n + i] = 0; } }
  for (let k = 0; k < 2; k++) reach(n, (i, j, w) => { const v = far[j]! + w; if (v < far[i]!) { far[i] = v; out[i] = out[j]!; } });
  for (let i = 0; i < out.length; i++) if (out[i]! < 0) out[i] = 0;
  return { owner: out, off: far };
}

export function createSheets(view: HTMLElement, failed: () => void): Sheets {
  const land = div('atlas__sheet is-continent', view), zone = div('atlas__sheet is-zone', view), beyond = new Map<string, HTMLCanvasElement>();
  /** Nobody has painted a sheet of a neighbor yet: as soon as its ground is here it is drawn from that, ten metres to a pixel, cut out along its border. */
  const survey = (n: NearLand): void => {
    const STEP = 10, xs = n.area.map((p) => p[0]), zs = n.area.map((p) => p[1]), x0 = Math.min(...xs), z0 = Math.min(...zs), N = Math.ceil(Math.max(Math.max(...xs) - x0, Math.max(...zs) - z0) / STEP), c = h('canvas', '', null); beyond.set(n.id, c); c.width = c.height = N;
    c.style.cssText = `position:absolute;left:${(x0 - ZONE_SHEET.x0) / COARSE}px;top:${(z0 - ZONE_SHEET.z0) / COARSE}px;width:${(N * STEP) / COARSE}px;height:${(N * STEP) / COARSE}px`; zone.insertBefore(c, whose);
    landLabour().ask({ k: 'chart', o: { x0: x0 + STEP / 2, z0: z0 + STEP / 2, step: STEP, n: N, whole: true } }, (a) => {
      const g = c.getContext('2d'); if (!g) return; g.putImageData(new ImageData(new Uint8ClampedArray(a.rgba), N, N), 0, 0);
      g.globalCompositeOperation = 'destination-in'; g.beginPath(); for (const [x, z] of n.area) g.lineTo((x - x0) / STEP, (z - z0) / STEP); g.fill();
    });
  };
  const whose = h('canvas', 'atlas__whose', zone);
  let ready = false, asked = false, moves = false, lines: Continent | null = null, shown = false; const fine: HTMLImageElement[] = []; let grounds: ReturnType<typeof spread> | null = null, groundsBy: Int8Array | Int16Array | null = null;
  const picture = (into: HTMLElement, name: string, box: { x: number; y: number; w: number; h: number }): HTMLImageElement => { const i = h('img', '', null, { alt: '', draggable: 'false' }); i.style.cssText = `left:${box.x}px;top:${box.y}px;width:${box.w}px;height:${box.h}px`; i.decoding = 'async'; i.src = at(name); into.insertBefore(i, into === zone ? whose : null); return i; };
  const base = picture(zone, 'zone', { x: 0, y: 0, w: (ZONE_SHEET.x1 - ZONE_SHEET.x0) / COARSE, h: (ZONE_SHEET.z1 - ZONE_SHEET.z0) / COARSE });
  // The mask of the land as well: a sheet without anybody's colour on it would say that nobody holds anything.
  const mask = new Image(), tints = document.createElement('canvas'); tints.width = 0; mask.src = at('land'); Promise.all([base.decode(), mask.decode()]).then(() => { ready = true; }, failed);
  const self: Sheets = {
    get ready() { return ready; }, get continent() { return shown ? lines : null; },
    fetchContinent() {
      if (asked) return; asked = true; const s = CONTINENT_SHEET, img = picture(land, 'continent', { x: 0, y: 0, w: 2400, h: (2400 * (s.z1 - s.z0)) / (s.x1 - s.x0) });
      void Promise.all([fetch(at('lines')).then((r) => r.json() as Promise<Continent>), img.decode()]).then(([c]) => { lines = c; shown = true; }, () => { asked = false; img.remove(); failed(); });
    },
    place(e, o, dense, moving) {
      // Held as one picture only while it moves: a browser that is told so never paints it again, and it would stay as coarse as it was when it was small.
      if (moving !== moves) { moves = moving; zone.classList.toggle('is-moving', moving); land.classList.toggle('is-moving', moving); }
      const put = (el: HTMLElement, x: number, z: number, scale: number): void => { el.style.transform = `translate(${toX(e, o, x).toFixed(2)}px,${toY(e, o, z).toFixed(2)}px) scale(${scale.toFixed(6)})`; }, share = zoneShare(e.k, o);
      for (const n of NEAR_LANDS) if (!beyond.has(n.id) && neighborHere(n.id)) survey(n);
      zone.hidden = share <= 0; land.hidden = share >= 1; zone.style.opacity = share.toFixed(3);
      if (share > 0) put(zone, ZONE_SHEET.x0, ZONE_SHEET.z0, e.k * COARSE); if (share < 1) put(land, CONTINENT_SHEET.x0, CONTINENT_SHEET.z0, (e.k * (CONTINENT_SHEET.x1 - CONTINENT_SHEET.x0)) / 2400);
      if (!fine.length && e.k * COARSE * dense > 1.25) for (const [i, name] of ['f00', 'f01', 'f10', 'f11'].entries()) { const w = (FINE_AT.w * FINE) / COARSE, hh = (FINE_AT.h * FINE) / COARSE, img = picture(zone, name, { x: (FINE_AT.x - ZONE_SHEET.x0) / COARSE + (i % 2) * w, y: (FINE_AT.z - ZONE_SHEET.z0) / COARSE + Math.floor(i / 2) * hh, w, h: hh }); img.classList.add('is-fine'); fine.push(img); void img.decode().then(() => { img.classList.add('is-there'); }, () => { img.remove(); }); }
    },
    tint(side, by) {
      const g = by ? { n: by.grid[0], x0: by.grid[1], z0: by.grid[2], step: by.grid[3], owner: by.owner } : groundsFor(FRONT_PLAN), N = GRID, cx = tints.getContext('2d'), to = whose.getContext('2d'); if (!cx || !to) return;
      if (tints.width !== N) { tints.width = tints.height = N; whose.width = whose.height = mask.naturalWidth || 880; const px = 1 / COARSE; whose.style.cssText = `left:${(GRID_AT - ZONE_SHEET.x0) * px}px;top:${(GRID_AT - ZONE_SHEET.z0) * px}px;width:${N * GRID_M * px}px;height:${N * GRID_M * px}px`; }
      if (groundsBy !== g.owner) { groundsBy = g.owner; grounds = null; } const { owner, off } = grounds ??= spread(g);
      const of = new Uint8Array(N * N), far = new Float32Array(N * N).fill(1e6); for (let i = 0; i < of.length; i++) of[i] = side(owner[i]!);
      for (let i = N; i < of.length - N; i++) if (of[i - 1] !== of[i] || of[i + 1] !== of[i] || of[i - N] !== of[i] || of[i + N] !== of[i]) far[i] = 0;
      reach(N, (i, j, w) => { const v = far[j]! + w; if (v < far[i]!) far[i] = v; });
      const img = cx.createImageData(N, N); for (let i = 0; i < of.length; i++) { const s = of[i] as 0 | 1 | 2; if (!s) continue; const c = s === 1 ? OURS : THEIRS; img.data[i * 4] = c[0]; img.data[i * 4 + 1] = c[1]; img.data[i * 4 + 2] = c[2]; img.data[i * 4 + 3] = (FAR[s] + (NEAR[s] - FAR[s]) * Math.exp(-((far[i]! * GRID_M) / FADE_M))) * Math.exp(-((off[i]! * GRID_M) / 260)); } cx.putImageData(img, 0, 0);
      // Soft within, and as sharp as the coast at its edge.
      const W = whose.width; to.globalCompositeOperation = 'copy'; to.imageSmoothingQuality = 'high'; to.drawImage(tints, 0, 0, W, W); to.globalCompositeOperation = 'destination-in'; to.drawImage(mask, 0, 0, W, W); to.globalCompositeOperation = 'source-over';
    },
  };
  return self;
}
