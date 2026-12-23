import { NODE_IDS, NODES, worldScatter, type ScatterKind } from '@frontier/shared';
import { dataUri, INK } from '../icons/draw.ts';
import { ashLine, MAP_H, MAP_W, poly, roadLines, shaky, smooth, toMap, type P } from './geometry.ts';

/** Trees and rocks as a cartographer would dot them in, 10 units tall, standing on (0, 0). */
export const GLYPHS: Readonly<Partial<Record<ScatterKind, string>>> = {
  tree: '<path fill="#848a50" d="M-4.500 -5.500a4.500 4.500 0 1 1 9 0a4 3.500 0 0 1 -9 0z"/><path fill="none" d="M0 0V-4"/>',
  pine: '<path fill="#66764a" d="M0 -11L4 -2H-4z"/><path fill="none" d="M0 0V-2"/>',
  deadtree: '<path fill="none" d="M0 0V-9M0 -4L-3.500 -8M0 -5.500L3.500 -9.500"/>',
  boulder: '<path fill="#b7a68b" d="M-4 0L-3 -4L1 -5L4 -2L4 0z"/>',
  oak: '<path fill="#747f49" d="M-5.500 -6a5.500 5 0 1 1 11 0a5 4 0 0 1 -11 0z"/><path fill="none" d="M0 0V-4"/>',
  beech: '<path fill="#6f8048" d="M-5 -8a5 5.500 0 1 1 10 0a5 4 0 0 1 -10 0z"/><path fill="none" d="M0 0V-5"/>',
  fir: '<path fill="#54664a" d="M0 -15L3 -9H1.800L4.500 -3H-4.500L-1.800 -9H-3z"/><path fill="none" d="M0 0V-3"/>',
  snag: '<path fill="none" d="M0 0V-12M0 -5L-4 -9M0 -7L4 -12M0 -9L-2.500 -12"/>',
  birch: '<path fill="#a39d62" d="M-3 -7a3 4.500 0 1 1 6 0a3 3.500 0 0 1 -6 0z"/><path fill="none" d="M0 0V-5"/>',
  willow: '<path fill="#8a9160" d="M-5 -2a5 7 0 0 1 10 0l-2 -1l-1.500 1l-1.500 -1l-1.500 1l-1.500 -1z"/><path fill="none" d="M0 0V-3"/>',
  webtree: '<path fill="#6a6480" d="M0 -11L4 -2H-4z"/><path fill="none" d="M0 0V-2M-3 -5L3 -7"/>',
  obsidian: '<path fill="#5d4d74" d="M-3 0L-1 -9L1 -3L3 -6L4 0z"/>',
};
/** Everything between two drawn props would be ink; keep a real subset with air around it. */
const SPACING = 15;

function props(): string {
  const kept: P[] = [];
  let out = '';
  // Back to front, so nearer trees overlap farther ones.
  for (const s of [...worldScatter()].sort((a, b) => a.z - b.z)) {
    const q = toMap(s.x, s.z);
    if (q.x < 14 || q.x > MAP_W - 14 || q.y < 18 || q.y > MAP_H - 10) continue;
    if (kept.some((k) => (k.x - q.x) ** 2 + (k.y - q.y) ** 2 < SPACING ** 2)) continue;
    // Room for names under the settlements.
    if (NODE_IDS.some((id) => { const n = toMap(NODES[id].x, NODES[id].z); return Math.abs(n.x - q.x) < 52 && q.y > n.y - 42 && q.y < n.y + 52; })) continue;
    kept.push(q);
    out += `<g transform="translate(${q.x.toFixed(1)} ${q.y.toFixed(1)}) scale(${(0.86 + (s.seed % 30) / 100).toFixed(2)})">${GLYPHS[s.kind] ?? ''}</g>`;
  }
  return `<g stroke="#4a3226" stroke-width="1.100" stroke-linejoin="round" stroke-linecap="round" opacity=".78">${out}</g>`;
}

const LAND = '#b5a474';
/** Ash creeps down from the north in washes, each with a broken ink edge. */
const WASHES: readonly (readonly [level: number, fill: string])[] = [[0.08, '#aa9a72'], [0.3, '#998871'], [0.55, '#83726a'], [0.82, '#6c5d5e']];
function ash(): string {
  return WASHES.map(([level, fill]) => {
    const edge = ashLine(level).map((q) => shaky(q));
    return `<path fill="${fill}" d="${smooth(edge)}L${MAP_W} 0L0 0z"/><path fill="none" stroke="#6b5040" stroke-width=".9" stroke-dasharray="11 4 3 6" opacity=".45" d="${smooth(edge)}"/>`;
  }).join('');
}

const roads = (): string => {
  const d = roadLines.map(smooth).join('');
  return `<path fill="none" stroke="#5c3b26" stroke-width="5" stroke-linecap="round" d="${d}"/><path fill="none" stroke="#cdb88a" stroke-width="2.600" stroke-linecap="round" d="${d}"/>`;
};

export function rose(x: number, y: number): string {
  const arm = (a: number, r: number) => `<g transform="rotate(${a})"><path fill="#f6e8c4" d="M0 ${-r}L4 -4H0z"/><path fill="#5c3b26" d="M0 ${-r}L-4 -4H0z"/></g>`;
  return `<g transform="translate(${x} ${y})" stroke="#3b2618" stroke-width="1" stroke-linejoin="round"><circle r="13" fill="none"/>${[45, 135, 225, 315].map((a) => arm(a, 14)).join('')}${[90, 180, 270].map((a) => arm(a, 20)).join('')}${arm(0, 24)}</g>`
    + `<text x="${x}" y="${y - 27}" text-anchor="middle" font-family="Palatino Linotype,Book Antiqua,Palatino,Georgia,serif" font-weight="700" font-size="13" fill="#3b2618">N</text>`;
}
export const scaleBar = (x: number, y: number): string => `<g stroke="#3b2618" stroke-width="1.200"><path fill="#3b2618" d="M${x} ${y}h25v4h-25zM${x + 50} ${y}h25v4h-25z"/><path fill="#f6e8c4" d="M${x + 25} ${y}h25v4h-25zM${x + 75} ${y}h25v4h-25z"/></g>`
  + `<text x="${x + 50}" y="${y - 5}" text-anchor="middle" font-family="Palatino Linotype,Book Antiqua,Palatino,Georgia,serif" font-weight="700" font-size="11.500" fill="#3b2618">100 m</text>`;

/** Torn a little all around. */
export function tornSheet(w: number, h: number): string {
  const pts: P[] = [];
  const edge = (ax: number, ay: number, bx: number, by: number) => {
    const n = Math.round(Math.hypot(bx - ax, by - ay) / 13);
    for (let i = 0; i < n; i++) { const t = i / n, k = Math.sin(i * 12.9898 + ax + by * 0.7) * 43758.5453, r = (k - Math.floor(k)) * 3.2; pts.push({ x: ax + (bx - ax) * t + (ay === by ? 0 : ax ? -r : r), y: ay + (by - ay) * t + (ax === bx ? 0 : ay ? -r : r) }); }
  };
  edge(0, 0, w, 0); edge(w, 0, w, h); edge(w, h, 0, h); edge(0, h, 0, 0);
  return poly(pts, true);
}

let uri: string | null = null, plainUri: string | null = null;
/** Everything on the map that never changes, as one picture the browser rasterises once. `plain`: only the land and its roads, for the small round map. */
export function mapPaper(plain = false): string {
  if (plain) return plainUri ??= dataUri(`<svg xmlns="http://www.w3.org/2000/svg" width="${MAP_W}" height="${MAP_H}" viewBox="0 0 ${MAP_W} ${MAP_H}"><path fill="${LAND}" d="M0 0H${MAP_W}V${MAP_H}H0z"/>${ash()}${roads()}</svg>`);
  if (uri) return uri;
  const s = tornSheet(MAP_W, MAP_H);
  uri = dataUri(`<svg xmlns="http://www.w3.org/2000/svg" width="${MAP_W}" height="${MAP_H}" viewBox="0 0 ${MAP_W} ${MAP_H}"><clipPath id="s"><path d="${s}"/></clipPath><g clip-path="url(#s)">`
    + `<path fill="${LAND}" d="M0 0H${MAP_W}V${MAP_H}H0z"/>${ash()}${roads()}${props()}${rose(362, 556)}${scaleBar(24, 577)}`
    + `<path fill="none" stroke="#3b2618" stroke-width="1.200" d="M7.500 7.500H${MAP_W - 7.5}V${MAP_H - 7.5}H7.500z"/><path fill="none" stroke="#5a3a24" stroke-width="16" opacity=".26" d="${s}"/></g><path fill="none" stroke="${INK}" stroke-width="2.500" d="${s}"/></svg>`);
  return uri;
}
