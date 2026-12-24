import { BARROWS, QUARRY, VALE_STRUCTURES, onRamp, valeGround, valeScatter } from '@frontier/shared';
import { dataUri, INK } from '../icons/draw.ts';
import { drawBuildings } from './buildings.ts';
import { smoothLoop } from './contour.ts';
import { smooth } from './geometry.ts';
import { GLYPHS, rose, scaleBar, tornSheet } from './paper.ts';
import { isKeptFree, peaks, PLATES, toVale, VALE_H, VALE_W, valeBrook, valeRoads, washOf, type Wash } from './valeGeometry.ts';

const LAND = '#b5a474';
const WASHES: readonly (readonly [Wash, string])[] = [['forest', '#8b8d5c'], ['pine', '#6f7a63'], ['heath', '#a2867f'], ['farm', '#bd9d56'], ['grave', '#918b78'], ['web', '#7c7180'], ['blight', '#75676a']];
/** Trees further apart than this, or the wood would be one lump of ink. */
const SPACING = 13;

function washes(plain: boolean): string {
  return WASHES.map(([kind, fill]) => {
    const d = washOf(kind).map(smoothLoop).join('');
    const ground = `<path fill="${fill}" fill-rule="evenodd" d="${d}"/>`;
    return plain ? ground : `${ground}<path fill="none" stroke="#4d3a2c" stroke-width=".9" stroke-dasharray="11 4 3 6" opacity=".5" d="${d}"/>`;
  }).join('');
}

/** A dark shore, and the hatching that says: deep. */
function lake(): string {
  const shore = washOf('lake').map(smoothLoop).join('');
  const inner = [0.22, 0.42].map((l, i) => `<path fill="${i ? '#3c5f6b' : '#4b717b'}" d="${washOf('lake', l).map(smoothLoop).join('')}"/>`).join('');
  return `<path fill="#5e8389" stroke="${INK}" stroke-width="2.200" d="${shore}"/><path fill="none" stroke="#a8bdb4" stroke-width="1.200" opacity=".7" d="${washOf('lake', 0.1).map(smoothLoop).join('')}"/>${inner}`
    + `<g fill="none" stroke="#a8c4c4" stroke-width="1.200" stroke-linecap="round" opacity=".7">${[[540, 340], [566, 366], [534, 388], [562, 316], [548, 412]].map(([x, y]) => `<path d="M${x! - 7} ${y}q3.500 -3 7 0t7 0"/>`).join('')}</g>`;
}

/** The pit: hatching down to a black floor, and the ramp. */
function quarry(): string {
  const c = toVale(QUARRY.x, QUARRY.z), grown = (k: number) => smoothLoop(QUARRY.floor.map(([dx, dz]) => { const l = Math.hypot(dx, dz); return { x: c.x + dx * (1 + k / l), y: c.y + dz * (1 + k / l) }; }));
  let ticks = '';
  QUARRY.floor.forEach(([ax, az], i) => {
    const [bx, bz] = QUARRY.floor[(i + 1) % QUARRY.floor.length]!, n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 5));
    for (let k = 0; k < n; k++) {
      const x = ax + ((bx - ax) * k) / n, z = az + ((bz - az) * k) / n, l = Math.hypot(x, z), long = (i + k) % 2 ? 1 : 0.88;
      if (onRamp(QUARRY.x + x * 1.12, QUARRY.z + z * 1.12) > 0.4) continue;
      ticks += `M${(c.x + x * (1 + 9 / l)).toFixed(1)} ${(c.y + z * (1 + 9 / l)).toFixed(1)}L${(c.x + x * long).toFixed(1)} ${(c.y + z * long).toFixed(1)}`;
    }
  });
  return `<path d="${grown(10)}" fill="#93826a"/><path d="${grown(0)}" fill="#6d5d50"/><path fill="none" stroke="#3b2618" stroke-width="1.400" stroke-linecap="round" d="${ticks}"/>`;
}

const brook = (): string => { const d = smooth([...valeBrook]); return [[INK, 7.4, 1], ['#5e8389', 5, 1], ['#a8bdb4', 1, 0.6]].map(([c, w, o]) => `<path fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}" d="${d}"/>`).join(''); };
const roads = (): string => valeRoads.map((r) => { const d = smooth(r.points); return `<path fill="none" stroke="#4a3022" stroke-width="${r.half * 2 + 1.600}" stroke-linecap="round" d="${d}"/><path fill="none" stroke="#cdb88a" stroke-width="${r.half * 2 - 1}" stroke-linecap="round" d="${d}"/>`; }).join('');

const mountains = (): string => `<g stroke="#4d3a2c" stroke-width=".9" stroke-linejoin="round" opacity=".9">${peaks().map((p) => `<g transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) scale(${p.s.toFixed(2)})"><path fill="#a3926f" d="M-15 5L-7 -7L-2 -14L3 5z"/><path fill="#77674f" d="M-2 -14L4 -8L14 5H3z"/><path fill="none" d="M2 -7L5 1M6 -4L9 3"/></g>`).join('')}</g>`;
const mounds = (): string => BARROWS.map((b) => { const p = toVale(b.x, b.z); return `<ellipse fill="#7f7d62" stroke="#3b2a20" stroke-width="1.200" rx="${b.wide}" ry="${b.long}" transform="translate(${p.x} ${p.y}) rotate(${((-b.turn * 180) / Math.PI).toFixed(0)})"/>`; }).join('');

const plates = (): string => PLATES.map((c) => `<ellipse cx="${c.x}" cy="${c.y}" rx="${c.w + 6}" ry="${c.h + 4}" fill="${LAND}" opacity=".8"/>`).join('');

/** Trees that have no sign of their own are drawn like their cousins. */
const LIKE: Readonly<Record<string, 'oak' | 'fir' | 'birch' | 'boulder'>> = { spruce: 'fir', larch: 'fir', pine: 'fir', poplar: 'birch', rowan: 'birch', menhir: 'boulder', tor: 'boulder' };
function trees(): string {
  const cells = new Map<string, boolean>();
  let out = '';
  for (const s of [...valeScatter()].sort((a, b) => a.z - b.z)) {
    const q = toVale(s.x, s.z);
    if (q.x < 34 || q.x > VALE_W - 34 || q.y < 38 || q.y > VALE_H - 26 || isKeptFree(q)) continue;
    // Meadows keep one in three: enough to say that something grows there.
    const g = valeGround(s.x, s.z);
    if (Math.max(g.forest, g.pine, g.web) < 0.4 && s.seed % 3) continue;
    const key = `${Math.floor(q.x / SPACING)},${Math.floor(q.y / SPACING)}`;
    if (cells.has(key)) continue;
    cells.set(key, true);
    out += `<g transform="translate(${q.x.toFixed(1)} ${q.y.toFixed(1)}) scale(${(0.8 + (s.seed % 30) / 100).toFixed(2)})">${GLYPHS[s.kind] ?? GLYPHS[LIKE[s.kind] ?? 'oak']}</g>`;
  }
  return `<g stroke="#3b2a20" stroke-width="1.100" stroke-linejoin="round" stroke-linecap="round" opacity=".85">${out}</g>`;
}

const made: { full?: string; plain?: string } = {};
/**
 * Everything on the map that never changes, as one picture the browser rasterises once. `plain`: for
 * the small round one on the HUD, which is drawn while somebody is already walking: no trees, no frame.
 */
export function valePaper(plain = false): string {
  const known = plain ? made.plain : made.full;
  if (known) return known;
  const open = `<svg xmlns="http://www.w3.org/2000/svg" width="${VALE_W}" height="${VALE_H}" viewBox="0 0 ${VALE_W} ${VALE_H}">`;
  const land = `<path fill="${LAND}" d="M0 0H${VALE_W}V${VALE_H}H0z"/>${washes(plain)}${brook()}${lake()}${quarry()}${roads()}`, built = drawBuildings(VALE_STRUCTURES, toVale);
  if (plain) return made.plain = dataUri(`${open}${land}${mounds()}${built}</svg>`);
  const s = tornSheet(VALE_W, VALE_H);
  return made.full = dataUri(`${open}<clipPath id="s"><path d="${s}"/></clipPath><g clip-path="url(#s)">${land}${mounds()}${mountains()}${trees()}${built}${plates()}${rose(PLATES[0].x, PLATES[0].y)}${scaleBar(PLATES[1].x - 50, PLATES[1].y + 4)}`
    + `<path fill="none" stroke="#2a1a12" stroke-width="1.200" d="M7.500 7.500H${VALE_W - 7.5}V${VALE_H - 7.5}H7.500z"/><path fill="none" stroke="#5a3a24" stroke-width="16" opacity=".26" d="${s}"/><path fill="none" stroke="#3a2418" stroke-width="7" opacity=".3" d="${s}"/></g><path fill="none" stroke="${INK}" stroke-width="2.500" d="${s}"/></svg>`);
}
